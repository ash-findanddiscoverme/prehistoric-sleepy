import { prisma } from "@/lib/db/prisma";
import { getProject } from "@/lib/db/projects";
import { runPipeline, getPipelineState } from "./pipeline";

const BASE_WPM = 150;

function getWPM(voiceSpeed?: number | null): number {
  return Math.round(BASE_WPM * (voiceSpeed ?? 1.0));
}

async function callOpenAI(
  messages: { role: string; content: string }[],
  options: { jsonMode?: boolean; temperature?: number } = {}
) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");

  const model = process.env.OPENAI_LLM_MODEL ?? "gpt-4o";

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
  };
  if (options.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.choices[0].message.content as string;
}

export async function generateOutline(projectId: string) {
  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }
  if (!project.topic) {
    return { success: false as const, error: "Project has no topic set" };
  }

  const targetDurationMin = project.targetDurationMin ?? 10;
  const voiceSpeed = project.voiceSpeed;
  const wpm = getWPM(voiceSpeed);
  const totalTargetWords = targetDurationMin * wpm;
  const sectionCountHint = Math.max(5, Math.min(15, Math.round(targetDurationMin / 2.5)));

  const prompt = [
    `You are a professional scriptwriter. Generate a structured outline for a narration script.`,
    `Topic: ${project.topic}`,
    `Tone: ${project.tone}`,
    `Target total word count: ${totalTargetWords} words`,
    `Generate approximately ${sectionCountHint} sections (between 5 and 15).`,
    `Each section should have a clear "title" and a brief "summary" describing what will be covered.`,
    `Return JSON with a "sections" array where each element has "title" (string) and "summary" (string).`,
  ].join("\n");

  const raw = await callOpenAI(
    [{ role: "user", content: prompt }],
    { jsonMode: true, temperature: 0.7 }
  );

  const parsed = JSON.parse(raw) as { sections: { title: string; summary: string }[] };
  const sections = parsed.sections;

  if (!sections || sections.length === 0) {
    return { success: false as const, error: "LLM returned no sections" };
  }

  const sectionCount = sections.length;
  const averageWords = Math.round(totalTargetWords / sectionCount);

  const targetWordsPerSection = sections.map((_, i) => {
    const isEdge = i === 0 || i === sectionCount - 1;
    if (isEdge) return Math.round(averageWords * 0.6);
    return Math.round(averageWords * (1 + (0.4 * 2) / (sectionCount - 2)));
  });

  await prisma.scriptSection.deleteMany({ where: { projectId } });

  await prisma.scriptSection.createMany({
    data: sections.map((s, i) => ({
      projectId,
      order: i,
      title: s.title,
      summary: s.summary,
      targetWords: targetWordsPerSection[i],
    })),
  });

  await prisma.project.update({
    where: { id: projectId },
    data: { scriptStatus: "outlined" },
  });

  return { success: true as const, sectionCount };
}

export async function generateScriptContent(projectId: string) {
  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  const sections = project.scriptSections;
  if (!sections || sections.length === 0) {
    return { success: false as const, error: "No script sections found — generate an outline first" };
  }

  let previousContent = "";

  for (const section of sections) {
    const prompt = [
      "You are a professional scriptwriter writing narration for a video that will be read aloud by an AI voice (ElevenLabs v3).",
      "",
      "Topic: " + (project.topic ?? ""),
      "Tone: " + project.tone,
      "",
      "Section title: " + section.title,
      "Section summary: " + (section.summary ?? ""),
      "Target word count: " + (section.targetWords ?? 200) + " words",
      previousContent
        ? "\nPrevious section content (for narrative flow):\n" + previousContent.substring(0, 500)
        : "This is the first section of the script.",
      "",
      "WRITING STYLE RULES:",
      "- Write in a natural, conversational narrative style",
      "- Use varied sentence lengths - mix short punchy sentences with longer flowing ones",
      "- Use ellipses (...) for natural pauses and thoughtful moments",
      "- Use dashes (--) for dramatic pauses or asides",
      "- Emphasise KEY words by writing them naturally in context",
      "- Write as if speaking to a listener, not reading an essay",
      "- Include rhetorical questions to engage the listener",
      "- Use sensory language - describe what things look, sound, and feel like",
      "- Build paragraphs with a rhythm: setup, development, payoff",
      "- Vary paragraph length - some short single-line paragraphs for impact",
      "",
      "FORBIDDEN:",
      "- Do not include section titles or headings",
      "- Do not include meta-commentary or instructions",
      "- Do not use bullet points or lists",
      "- Do not start with 'In this section' or 'Let us explore'",
      "- Do not use overly academic or formal language",
      "",
      "Write ONLY the narration text.",
    ].join("\n");
    const content = await callOpenAI(
      [{ role: "user", content: prompt }],
      { temperature: 0.7 }
    );

    await prisma.scriptSection.update({
      where: { id: section.id },
      data: { content },
    });

    previousContent = content;
  }

  await prisma.project.update({
    where: { id: projectId },
    data: { scriptStatus: "complete" },
  });

  return { success: true as const };
}

export async function finalizeScript(projectId: string) {
  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  const sections = project.scriptSections;
  if (!sections || sections.length === 0) {
    return { success: false as const, error: "No script sections found" };
  }

  const fullScript = sections
    .map((s) => s.content ?? "")
    .filter(Boolean)
    .join("\n\n");

  const wordCount = fullScript.split(/\s+/).filter(Boolean).length;
  const wpm = getWPM(project.voiceSpeed);
  const estimatedDurationMin = Math.round((wordCount / wpm) * 10) / 10;

  return { success: true as const, fullScript, wordCount, estimatedDurationMin };
}


export async function reviseSection(
  projectId: string,
  sectionId: string,
  feedback: string
) {
  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  const section = project.scriptSections.find((s) => s.id === sectionId);
  if (!section) {
    return { success: false as const, error: "Section not found" };
  }

  if (!section.content) {
    return { success: false as const, error: "Section has no content to revise" };
  }

  const prompt = [
    "You are a professional scriptwriter revising narration for a video that will be read aloud by an AI voice (ElevenLabs v3).",
    "Topic: " + (project.topic ?? ""),
    "Tone: " + project.tone,
    "",
    "Section title: " + section.title,
    "Section summary: " + (section.summary ?? ""),
    "Target word count: " + (section.targetWords ?? 200) + " words",
    "",
    "Current content:",
    '"""',
    section.content,
    '"""',
    "",
    "Feedback from the user:",
    '"""',
    feedback,
    '"""',
    "",
    "WRITING STYLE RULES:",
    "- Write in a natural, conversational narrative style",
    "- Use varied sentence lengths - mix short punchy sentences with longer flowing ones",
    "- Use ellipses (...) for natural pauses and thoughtful moments",
    "- Use dashes (--) for dramatic pauses or asides",
    "- Emphasise KEY words by writing them naturally in context",
    "- Write as if speaking to a listener, not reading an essay",
    "- Include rhetorical questions to engage the listener",
    "- Use sensory language - describe what things look, sound, and feel like",
    "- Build paragraphs with a rhythm: setup, development, payoff",
    "- Vary paragraph length - some short single-line paragraphs for impact",
    "",
    "FORBIDDEN:",
    "- Do not include section titles or headings",
    "- Do not include meta-commentary or instructions",
    "- Do not use bullet points or lists",
    "- Do not start with 'In this section' or 'Let us explore'",
    "- Do not use overly academic or formal language",
    "",
    "Rewrite the section content based on the feedback. Keep the same target word count.",
    "Write ONLY the revised narration text.",
  ].join("\n");
  const revised = await callOpenAI(
    [{ role: "user", content: prompt }],
    { temperature: 0.7 }
  );

  await prisma.scriptSection.update({
    where: { id: sectionId },
    data: { content: revised },
  });

  return { success: true as const };
}


export async function generateSingleSectionContent(
  projectId: string,
  sectionId: string
) {
  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  const sections = project.scriptSections;
  const sectionIdx = sections.findIndex((s) => s.id === sectionId);
  if (sectionIdx < 0) {
    return { success: false as const, error: "Section not found" };
  }

  const section = sections[sectionIdx];
  const prevSection = sectionIdx > 0 ? sections[sectionIdx - 1] : null;
  const previousContent = prevSection?.content ?? null;

  const prompt = [
    "You are a professional scriptwriter writing narration for a video that will be read aloud by an AI voice (ElevenLabs v3).",
    "",
    "Topic: " + (project.topic ?? ""),
    "Tone: " + project.tone,
    "",
    "Section title: " + section.title,
    "Section summary: " + (section.summary ?? ""),
    "Target word count: " + (section.targetWords ?? 200) + " words",
    previousContent
      ? "\nPrevious section content (for narrative flow):\n" + previousContent.substring(0, 500)
      : "This is the first section of the script.",
    "",
    "WRITING STYLE RULES:",
    "- Write in a natural, conversational narrative style",
    "- Use varied sentence lengths - mix short punchy sentences with longer flowing ones",
    "- Use ellipses (...) for natural pauses and thoughtful moments",
    "- Use dashes (--) for dramatic pauses or asides",
    "- Emphasise KEY words by writing them naturally in context",
    "- Write as if speaking to a listener, not reading an essay",
    "- Include rhetorical questions to engage the listener",
    "- Use sensory language - describe what things look, sound, and feel like",
    "- Build paragraphs with a rhythm: setup, development, payoff",
    "- Vary paragraph length - some short single-line paragraphs for impact",
    "",
    "FORBIDDEN:",
    "- Do not include section titles or headings",
    "- Do not include meta-commentary or instructions",
    "- Do not use bullet points or lists",
    "- Do not start with 'In this section' or 'Let us explore'",
    "- Do not use overly academic or formal language",
    "",
    "Write ONLY the narration text.",
  ].join("\n");
  const generatedContent = await callOpenAI(
    [{ role: "user", content: prompt }],
    { temperature: 0.7 }
  );

  await prisma.scriptSection.update({
    where: { id: sectionId },
    data: { content: generatedContent },
  });

  return { success: true as const };
}

export async function generateWithPipeline(projectId: string) {
  const result = await runPipeline(projectId);
  if (!result.success) {
    return { success: false as const, error: result.error ?? "Pipeline failed" };
  }
  return { success: true as const };
}

export async function getPipelineStatus(projectId: string) {
  const state = await getPipelineState(projectId);
  return state;
}
