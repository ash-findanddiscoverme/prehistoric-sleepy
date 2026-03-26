import type {
  LLMProvider,
  ScenePlanInput,
  ScenePlanResult,
  ImagePromptInput,
  ImagePromptResult,
  PlannedScene,
} from "./types";

// ─── Style rules (shared with real providers) ────────────────────

export const STYLE_RULES = {
  positiveModifiers: [
    "high quality visuals",
    "muted earthy color palette with atmospheric haze",
    "professional composition",
    "appropriate mood",
    "soft ambient lighting with volumetric fog",
    "cinematic wide-angle composition",
    "detailed environment",
  ],
  negativeModifiers: [
    "modern objects",
    "text",
    "watermarks",
    "human figures",
    "buildings",
    "vehicles",
    "bright neon colors",
    "harsh lighting",
    "cartoon style",
    "anime",
    "low quality",
    "blurry",
    "deformed",
  ],
} as const;

// ─── Mock Scene Templates ────────────────────────────────────────

const SCENE_TEMPLATES = [
  {
    titleTemplate: "The Ancient Landscape",
    summaryTemplate: "Establishing shot of the scene environment",
    visualBriefTemplate:
      "Sweeping panoramic vista of scene landscape at golden hour, towering environment details, mist rising from warm earth, distant volcanic mountains on the horizon",
  },
  {
    titleTemplate: "Life Emerges",
    summaryTemplate: "Introduction to the dominant life forms of the {era} era",
    visualBriefTemplate:
      "Close-up of subjects in their natural habitat, scene elements, dappled light filtering through ancient canopy, peaceful coexistence",
  },
  {
    titleTemplate: "The Ecosystem at Work",
    summaryTemplate: "Exploration of the interconnected prehistoric ecosystem",
    visualBriefTemplate:
      "Mid-range shot of a scene location with diverse life forms, reflections in still water, lush {era} vegetation along the banks, atmospheric depth",
  },
  {
    titleTemplate: "Forces of Nature",
    summaryTemplate: "Key elements of the world",
    visualBriefTemplate:
      "Dramatic aerial perspective of visual features, volcanic activity or tectonic shifts in the distance, storm clouds gathering, sense of immense time passing",
  },
  {
    titleTemplate: "Twilight of an Era",
    summaryTemplate: "Closing contemplation of the scene and its lasting impact",
    visualBriefTemplate:
      "Sunset over scene landscape, silhouettes of subjects against a warm sky, stars beginning to appear, peaceful and contemplative atmosphere",
  },
];

// ─── Mock Provider ───────────────────────────────────────────────

export class MockLLMProvider implements LLMProvider {
  readonly name = "mock";

  async planScenes(input: ScenePlanInput): Promise<ScenePlanResult> {
    const { transcript, tone, wordTimings } = input;
    const targetMin = input.targetDurationMs?.min ?? 20_000;
    const targetMax = input.targetDurationMs?.max ?? 40_000;
    const targetMid = (targetMin + targetMax) / 2;

    // Estimate total duration from word timings or assume ~150 wpm
    const words = transcript.split(/\s+/).filter(Boolean);
    const totalDurationMs = wordTimings?.length
      ? wordTimings[wordTimings.length - 1].endMs
      : Math.round((words.length / 150) * 60_000);

    // Calculate number of scenes
    const numScenes = Math.max(
      2,
      Math.min(SCENE_TEMPLATES.length, Math.round(totalDurationMs / targetMid))
    );

    // Split transcript into roughly equal chunks by sentence boundaries
    const sentences = splitIntoSentences(transcript);
    const sentencesPerScene = Math.ceil(sentences.length / numScenes);

    const scenes: PlannedScene[] = [];
    const sceneDuration = Math.round(totalDurationMs / numScenes);

    for (let i = 0; i < numScenes; i++) {
      const template = SCENE_TEMPLATES[i % SCENE_TEMPLATES.length];
      const start = i * sentencesPerScene;
      const end = Math.min(start + sentencesPerScene, sentences.length);
      const narration = sentences.slice(start, end).join(" ");

      if (!narration.trim()) continue;

      scenes.push({
        index: i,
        title: template.titleTemplate,
        narration,
        summary: template.summaryTemplate,
        visualBrief: template.visualBriefTemplate,
        startMs: i * sceneDuration,
        endMs: (i + 1) * sceneDuration,
      });
    }

    return { scenes, provider: "mock" };
  }

  async generateImagePrompt(input: ImagePromptInput): Promise<ImagePromptResult> {
    const { visualBrief, tone, themePreset, stylePreset } = input;

    // Build prompt from visual brief + style rules
    const positiveElements = [
      visualBrief,
      `${tone} tone`,
      `${themePreset.replace(/-/g, " ")} theme`,
      `${stylePreset.replace(/-/g, " ")} style`,
      ...STYLE_RULES.positiveModifiers,
    ];

    const prompt = positiveElements.join(", ");
    const negativePrompt = STYLE_RULES.negativeModifiers.join(", ");

    return { prompt, negativePrompt, provider: "mock" };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation followed by whitespace
  const raw = text.match(/[^.!?]+[.!?]+[\s]*/g) ?? [text];
  return raw.map((s) => s.trim()).filter(Boolean);
}
