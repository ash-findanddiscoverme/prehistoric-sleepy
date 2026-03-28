import type {
  LLMProvider,
  ScenePlanInput,
  ScenePlanResult,
  ImagePromptInput,
  ImagePromptResult,
  PlannedScene,
  CinematicPlanInput,
  CinematicPlanResult,
  CinematicScene,
} from "./types";
import { buildStyleBlock, getStyleNegatives } from "./style-definitions";
import { STYLE_RULES } from "./mock-provider";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";


interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function matchNarrationToTimings(
  narration: string,
  timings: WordTiming[]
): { startMs: number; endMs: number } {
  const narrationWords = narration.trim().split(" ").filter(Boolean).map(normalizeWord);
  if (narrationWords.length < 1 || timings.length < 1) {
    return { startMs: 0, endMs: 0 };
  }

  const firstWord = narrationWords[0];

  let bestStart = -1;
  let bestScore = 0;

  for (let i = 0; i <= timings.length - narrationWords.length; i++) {
    if (normalizeWord(timings[i].word) !== firstWord) continue;

    let score = 0;
    const checkLen = Math.min(5, narrationWords.length);
    for (let j = 0; j < checkLen; j++) {
      if (i + j < timings.length && normalizeWord(timings[i + j].word) === narrationWords[j]) {
        score++;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }

  if (bestStart < 0) bestStart = 0;

  const endIdx = Math.min(bestStart + narrationWords.length - 1, timings.length - 1);

  return {
    startMs: timings[bestStart].startMs,
    endMs: timings[endIdx].endMs,
  };
}

export class OpenAILLMProvider implements LLMProvider {
  readonly name = "openai";
  private apiKey: string;
  private model: string;

  constructor() {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new Error(
        "OPENAI_API_KEY is required for the OpenAI LLM provider. " +
          "Set it in your .env file, or use LLM_PROVIDER=mock for development."
      );
    }
    this.apiKey = key;
    this.model = process.env.OPENAI_LLM_MODEL ?? "gpt-4o";
  }

  async planScenes(input: ScenePlanInput): Promise<ScenePlanResult> {
    const { transcript, tone, wordTimings, targetDurationMs } = input;
    const minDuration = targetDurationMs?.min ?? 10_000;
    const maxDuration = targetDurationMs?.max ?? 30_000;
    const minSec = minDuration / 1000;
    const maxSec = maxDuration / 1000;

    let durationHint = "";
    if (wordTimings && wordTimings.length > 0) {
      const totalSec = Math.round(wordTimings[wordTimings.length - 1].endMs / 1000);
      const targetCount = Math.round((totalSec) / ((minSec + maxSec) / 2));
      durationHint = `The narration is ${totalSec} seconds long. Target approximately ${targetCount} scenes of ${minSec}-${maxSec} seconds each.`;
    }

    const rules = [
      "You are an expert video editor. Split the narration below into scenes.",
      "",
      "RULES:",
      "- Each scene should be " + minSec + " to " + maxSec + " seconds of spoken narration",
      "- Break at natural narrative boundaries",
      "- Each scene must have one coherent visual theme",
      "- EVERY word in the transcript must appear in exactly one scene",
      "- Scene narrations must be VERBATIM consecutive chunks of the transcript",
      "- The concatenation of all scene narrations must reconstruct the full transcript",
      "",
      durationHint,
      "",
      "The video has a " + tone + " tone.",
      "",
      "Return a JSON object with a scenes array. Each scene needs:",
      "narration - exact verbatim text from transcript",
      "title - short evocative title in 3 to 5 words",
      "summary - one sentence description",
      "visualBrief - detailed visual description for AI image generation",
    ].filter(Boolean).join("\n");

    const userMsg = "TRANSCRIPT:\n" + transcript + "\n\nReturn ONLY valid JSON.";

    const response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: rules },
          { role: "user", content: userMsg },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
        max_tokens: 16000,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(`OpenAI scene planning failed (${response.status}): ${errorBody}`);
    }

    const data = await response.json();
    const respContent = data.choices?.[0]?.message?.content ?? "{}";

    interface RawScene {
      narration: string;
      title: string;
      summary: string;
      visualBrief: string;
    }

    let parsed: { scenes?: RawScene[] };
    try {
      parsed = JSON.parse(respContent);
    } catch {
      throw new Error("Failed to parse scene planning response as JSON");
    }

    const rawScenes = parsed.scenes ?? [];

    const countWords = (text: string) => text.trim().split(" ").filter(Boolean).length;

    const scenes: PlannedScene[] = rawScenes.map((s, idx) => {
      let startMs = 0;
      let endMs = 0;

      if (wordTimings && wordTimings.length > 0) {
        const matched = matchNarrationToTimings(s.narration, wordTimings);
        startMs = matched.startMs;
        endMs = matched.endMs;
      } else {
        const msPerWord = 400;
        const words = countWords(s.narration);
        const prev = rawScenes.slice(0, idx);
        const prevWords = prev.reduce((sum, ps) => sum + countWords(ps.narration), 0);
        startMs = prevWords * msPerWord;
        endMs = startMs + words * msPerWord;
      }

      return {
        index: idx,
        title: s.title,
        narration: s.narration,
        summary: s.summary,
        visualBrief: s.visualBrief,
        startMs,
        endMs,
      };
    });

    for (let i = 1; i < scenes.length; i++) {
      if (scenes[i].startMs <= scenes[i - 1].startMs) {
        scenes[i].startMs = scenes[i - 1].endMs;
      }
      if (scenes[i].endMs <= scenes[i].startMs) {
        scenes[i].endMs = scenes[i].startMs + 10000;
      }
    }

    return { scenes, provider: this.name };
  }

    async generateImagePrompt(input: ImagePromptInput): Promise<ImagePromptResult> {
    const { narration, visualBrief, tone, stylePreset, previousVisualBrief } = input;

    const systemPrompt = `You are an expert at writing prompts for AI image generation. Create detailed evocative prompts for a narrated video with a ${tone} aesthetic.

Focus heavily on the PRIMARY SUBJECT with rich physical and material details
Describe the primary focal element first with detailed physical attributes. Then describe the scene context. No text or humans or modern elements.

Use cinematic composition with dramatic lighting. Video tone is ${tone} and style is ${stylePreset}.`;

    const userPrompt = `Create an image generation prompt for this scene:

Narration: ${narration}
Visual Brief: ${visualBrief}
${previousVisualBrief ? `Previous Scene: ${previousVisualBrief}` : ""}

Return JSON with "prompt" and "negativePrompt".`;

    const response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.5,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(`OpenAI prompt generation failed (${response.status}): ${errorBody}`);
    }

    const data = await response.json();
    const responseContent = data.choices?.[0]?.message?.content ?? "{}";

    let parsed: { prompt?: string; negativePrompt?: string };
    try {
      parsed = JSON.parse(responseContent);
    } catch {
      return {
        prompt: [visualBrief, ...STYLE_RULES.positiveModifiers].join(", "),
        negativePrompt: STYLE_RULES.negativeModifiers.join(", "),
        provider: this.name,
      };
    }

    return {
      prompt: parsed.prompt ?? visualBrief,
      negativePrompt: parsed.negativePrompt ?? STYLE_RULES.negativeModifiers.join(", "),
      provider: this.name,
    };
  }


  async planCinematicScenes(input: CinematicPlanInput): Promise<CinematicPlanResult> {
    const {
      narration,
      sectionTitle,
      sectionSummary,
      overallTopic,
      tone,
      stylePreset,
      wordTimings,
      previousSectionSummary,
      nextSectionSummary,
    } = input;

    const lastWordEndMs =
      wordTimings.length > 0 ? wordTimings[wordTimings.length - 1].endMs : 0;

    const systemParts: string[] = [
      "You are a cinematic director planning visual scenes for a narrated video. You must analyze the narration, identify key visual moments, and create detailed image generation prompts.",
      "",
      "CONTEXT:",
      `Topic: ${overallTopic}`,
      `Section: ${sectionTitle}`,
      `Section Summary: ${sectionSummary}`,
      `Tone: ${tone}`,
      previousSectionSummary ? `Previous section: ${previousSectionSummary}` : "",
      nextSectionSummary ? `Next section: ${nextSectionSummary}` : "",
      "",
      "STYLE ENFORCEMENT:",
      buildStyleBlock(stylePreset),
      "",
      "SCENE PLANNING RULES:",
      "- Identify 3-12 visual moments in the narration",
      "- Each scene maps to consecutive words (by index) from the narration",
      "- Important moments (score 7-10): shorter scenes (5-15 seconds) for impact",
      "- Narrative passages (score 4-6): medium scenes (15-25 seconds)",
      "- Transitions (score 1-3): brief scenes (8-12 seconds)",
      "- Every word must belong to exactly one scene, in order",
      "",
      "SHOT VARIATION RULES:",
      "- Never use the same shotType more than twice consecutively",
      "- Alternate between wide and close compositions",
      "- Include at least one close-up or extreme-close per 5 scenes",
      "- Include at least one extreme-wide or aerial per section",
      "- Vary camera motion between scenes",
      "",
      "SCENE TYPES (purpose):",
      "- establishing: set the visual world, wide shots, environment focus",
      "- narrative: advance the story, show what is being described",
      "- emotional: evoke feeling, abstract or symbolic imagery",
      "- detail: zoom into specifics, macro textures, close examination",
      "- transition: visual bridge, shift in environment or mood",
      "- climax: peak visual moment, most dramatic composition",
      "- reflection: calm pause, contemplative imagery",
      "",
      "SHOT TYPES:",
      "- extreme-wide: vast landscape, tiny subject, sense of scale",
      "- wide: full environment with subject visible",
      "- medium: subject in context, waist-up equivalent",
      "- close-up: tight on subject detail, texture visible",
      "- extreme-close: macro detail, abstract patterns from real objects",
      "- aerial: overhead or high-angle drone perspective",
      "- low-angle: looking upward, imposing, powerful",
      "- pov: first-person perspective, immersive",
      "- abstract: non-literal, conceptual, symbolic",
      "",
      "PROMPT WRITING RULES:",
      "- Line 1: Primary subject with specific physical detail (material, colour, form)",
      "- Line 2: Environment and setting with spatial depth",
      "- Line 3: Lighting direction, quality, and atmosphere",
      "- Line 4: Camera angle, lens, depth of field, composition",
      "- Line 5: Style modifiers from the style preset",
      "- Total: 40-80 words per prompt",
      "- FORBIDDEN words: beautiful, stunning, amazing, epic, breathtaking, gorgeous",
      "- USE specific words: textured, weathered, luminous, silhouetted, diffused, granular",
      "- Each prompt must be unique in structure, do not repeat sentence patterns",
      "",
      "NEGATIVE PROMPT:",
      `Use this base for all scenes: ${getStyleNegatives(stylePreset)}`,
      "Add scene-specific negatives when needed.",
      "",
      "CONTINUITY:",
      "- If scenes share a location, note what carries forward",
      "- Colour palette should evolve gradually",
      "- Maintain environmental consistency within related scenes",
      "",
      "OUTPUT FORMAT:",
      'Return a JSON object with a "scenes" array. Each scene must have:',
      "- title: evocative 3-5 word title",
      "- narration: exact verbatim text from the transcript for this scene",
      "- startWordIndex: index of first word (0-based)",
      "- endWordIndex: index of last word (inclusive)",
      "- purpose: one of the scene purpose types",
      "- shotType: one of the shot types",
      "- visualFocus: the primary visual subject (1-2 sentences)",
      "- environmentDesc: the setting/background (1 sentence)",
      '- lightingDesc: specific lighting (e.g. "low sun from the left casting long shadows")',
      '- cameraMotion: camera movement (e.g. "slow dolly forward", "static tripod", "gentle pan right")',
      "- emotionalTone: single word or short phrase",
      "- importanceScore: 1-10",
      "- prompt: the full Leonardo.ai image generation prompt (40-80 words)",
      "- negativePrompt: negative prompt string",
      "- continuityNote: what links to previous/next scene",
    ];

    const systemPrompt = systemParts.filter((l) => l !== undefined).join("\n");

    const userMessage = [
      "NARRATION:",
      input.narration,
      "",
      `WORD COUNT: ${wordTimings.length} words`,
      `TOTAL DURATION: ${Math.round(lastWordEndMs / 1000)} seconds`,
      "",
      "Plan the scenes. Return ONLY valid JSON.",
    ].join("\n");

    const response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.4,
        response_format: { type: "json_object" },
        max_tokens: 16000,
      }),
    });


    if (!response.ok) {
      const errorBody = await response.text().catch(() => "unknown error");
      throw new Error(
        `OpenAI cinematic planning failed (${response.status}): ${errorBody}`
      );
    }

    const data = await response.json();
    const respContent = data.choices?.[0]?.message?.content ?? "{}";

    let parsed: { scenes?: Record<string, unknown>[] };
    try {
      parsed = JSON.parse(respContent);
    } catch {
      throw new Error("Failed to parse cinematic planning response as JSON");
    }

    const rawScenes = parsed.scenes ?? [];


    const scenes: CinematicScene[] = rawScenes
      .filter(
        (s) =>
          typeof s.title === "string" &&
          typeof s.narration === "string" &&
          typeof s.prompt === "string" &&
          typeof s.startWordIndex === "number" &&
          typeof s.endWordIndex === "number"
      )
      .map((s, idx) => ({
        index: idx,
        title: s.title as string,
        narration: s.narration as string,
        startWordIndex: s.startWordIndex as number,
        endWordIndex: s.endWordIndex as number,
        purpose: (s.purpose as CinematicScene["purpose"]) ?? "narrative",
        shotType: (s.shotType as CinematicScene["shotType"]) ?? "wide",
        visualFocus: (s.visualFocus as string) ?? "",
        environmentDesc: (s.environmentDesc as string) ?? "",
        lightingDesc: (s.lightingDesc as string) ?? "",
        cameraMotion: (s.cameraMotion as string) ?? "static tripod",
        emotionalTone: (s.emotionalTone as string) ?? "",
        importanceScore: (s.importanceScore as number) ?? 5,
        prompt: s.prompt as string,
        negativePrompt: (s.negativePrompt as string) ?? getStyleNegatives(stylePreset),
        continuityNote: (s.continuityNote as string) ?? "",
      }));

    return { scenes, provider: this.name };
  }
}
