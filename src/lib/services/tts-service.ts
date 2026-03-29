import { getProject } from "@/lib/db/projects";
import { createAudioAsset } from "@/lib/db/audio-assets";
import { finalizeScript } from "@/lib/services/script-service";
import { ConcurrencyQueue } from "@/lib/utils/queue";

const ELEVENLABS_TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech/";

function estimateMp3DurationMs(bufferSize: number): number {
  const bytesPerSecond = 16000;
  return Math.round((bufferSize / bytesPerSecond) * 1000);
}

const ttsQueue = new ConcurrencyQueue(3);

async function fetchWithRetry(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(url, options);
    if (res.status === 429 && attempt < maxRetries) {
      const waitMs = Math.pow(2, attempt + 1) * 1000;
      console.log("[TTS] Rate limited, waiting " + waitMs + "ms before retry " + (attempt + 1));
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    return res;
  }
  throw new Error("TTS request failed after retries");
}

async function enhanceForV3(text: string, tone: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return text;

  const model = process.env.OPENAI_LLM_MODEL ?? "gpt-4o";

  const systemPrompt = [
    "You are an AI assistant that enhances narration text for ElevenLabs v3 text-to-speech.",
    "",
    "Your job is to add audio tags, emphasis, and punctuation to make the narration more expressive and dynamic.",
    "",
    "RULES:",
    "- Add audio tags like [sighs], [thoughtful], [excited], [whispers], [short pause], [long pause] where they naturally fit",
    "- Use ellipses (...) to add weight and natural pauses",
    "- Use CAPITALS for words that should be emphasised",
    "- Add question marks and exclamation marks where appropriate for natural speech rhythm",
    "- The tone is: " + tone,
    "- Do NOT change the actual words or meaning of the narration",
    "- Do NOT add dialogue tags or speaker labels",
    "- Do NOT overdo it - aim for 3-6 audio tags per paragraph, not on every sentence",
    "- Do NOT use tags like [music], [applause] or sound effects - only voice delivery tags",
    "- Suitable tags: [thoughtful], [sighs], [short pause], [long pause], [whispers], [excited], [curious], [sad], [warm], [serious], [gentle], [reflective]",
    "- Return ONLY the enhanced text, nothing else",
  ].join("\n");

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text },
        ],
        temperature: 0.4,
      }),
    });

    if (!res.ok) return text;

    const data = await res.json();
    const enhanced = data.choices?.[0]?.message?.content;
    return enhanced && enhanced.trim().length > 0 ? enhanced : text;
  } catch {
    return text;
  }
}

export async function generateNarrationAudio(projectId: string) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return { success: false as const, error: "ELEVENLABS_API_KEY is not configured" };
  }

  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  if (!project.voiceId) {
    return { success: false as const, error: "No voice selected. Choose a voice in Voice Settings first." };
  }

  const scriptResult = await finalizeScript(projectId);
  if (!scriptResult.success) {
    return { success: false as const, error: scriptResult.error };
  }

  if (!scriptResult.fullScript || scriptResult.fullScript.trim().length < 1) {
    return { success: false as const, error: "Script is empty. Generate script content first." };
  }

  const voiceSpeed = project.voiceSpeed ?? 1.0;

  const ttsUrl = ELEVENLABS_TTS_URL + project.voiceId;

  const enhancedText = await enhanceForV3(scriptResult.fullScript, project.tone);

  const ttsBody = {
    text: enhancedText,
    model_id: "eleven_v3",
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      speed: voiceSpeed,
      style: 0.3,
    },
  };

  console.log("[TTS] Calling ElevenLabs for project", projectId, "voice:", project.voiceId, "speed:", voiceSpeed, "words:", scriptResult.wordCount);

  const ttsRes = await ttsQueue.enqueue(() => fetchWithRetry(ttsUrl, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify(ttsBody),
  }));

  if (!ttsRes.ok) {
    const errorText = await ttsRes.text().catch(() => "Unknown error");
    console.error("[TTS] ElevenLabs error:", ttsRes.status, errorText);
    return { success: false as const, error: "ElevenLabs TTS failed (" + ttsRes.status + "): " + errorText.substring(0, 200) };
  }

  const arrayBuffer = await ttsRes.arrayBuffer();
  const audioBuffer = Buffer.from(arrayBuffer);

  console.log("[TTS] Received audio:", audioBuffer.length, "bytes");

  const asset = await createAudioAsset({
    projectId,
    projectSlug: project.slug,
    type: "narration",
    content: audioBuffer,
    originalFilename: "narration-tts.mp3",
    label: "AI Narration",
    mimeType: "audio/mpeg",
    durationMs: estimateMp3DurationMs(audioBuffer.length),
    metadata: {
      source: "elevenlabs-tts",
      voiceId: project.voiceId,
      voiceSpeed,
      wordCount: scriptResult.wordCount,
      estimatedDurationMin: scriptResult.estimatedDurationMin,
    },
  });

  return { success: true as const, assetId: asset.id };
}


export async function generateSectionNarration(projectId: string, sectionId: string) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return { success: false as const, error: "ELEVENLABS_API_KEY is not configured" };
  }

  const project = await getProject(projectId);
  if (!project) {
    return { success: false as const, error: "Project not found" };
  }

  if (!project.voiceId) {
    return { success: false as const, error: "No voice selected. Choose a voice in Voice Settings first." };
  }

  const section = project.scriptSections.find((s) => s.id === sectionId);
  if (!section) {
    return { success: false as const, error: "Section not found" };
  }

  if (!section.content || section.content.trim().length < 1) {
    return { success: false as const, error: "Section has no content. Generate content first." };
  }

  const voiceSpeed = project.voiceSpeed ?? 1.0;
  const ttsUrl = "https://api.elevenlabs.io/v1/text-to-speech/" + project.voiceId;

  const enhancedText = await enhanceForV3(section.content, project.tone);

  const ttsRes = await ttsQueue.enqueue(() => fetchWithRetry(ttsUrl, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: enhancedText,
      model_id: "eleven_v3",
      voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: voiceSpeed, style: 0.3 },
    }),
  }));

  if (!ttsRes.ok) {
    const errorText = await ttsRes.text().catch(() => "Unknown error");
    return { success: false as const, error: "ElevenLabs TTS failed (" + ttsRes.status + "): " + errorText.substring(0, 200) };
  }

  const arrayBuffer = await ttsRes.arrayBuffer();
  const audioBuffer = Buffer.from(arrayBuffer);

  const { createAudioAsset } = await import("@/lib/db/audio-assets");
  const asset = await createAudioAsset({
    projectId,
    projectSlug: project.slug,
    type: "narration",
    content: audioBuffer,
    originalFilename: "section-" + String(section.order).padStart(2, "0") + "-narration.mp3",
    label: "Section " + (section.order + 1) + ": " + section.title,
    mimeType: "audio/mpeg",
    durationMs: estimateMp3DurationMs(audioBuffer.length),
    metadata: { source: "elevenlabs-tts", sectionId, voiceId: project.voiceId, voiceSpeed },
  });

  const { prisma } = await import("@/lib/db/prisma");
  await prisma.scriptSection.update({
    where: { id: sectionId },
    data: { audioAssetId: asset.id },
  });

  return { success: true as const, assetId: asset.id };
}
