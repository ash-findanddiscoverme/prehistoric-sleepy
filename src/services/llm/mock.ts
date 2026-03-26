import type {
  LLMProvider,
  ScriptGenerationRequest,
  ScriptGenerationResult,
  ImagePromptRequest,
  ImagePromptResult,
} from "./types";

export class MockLLMProvider implements LLMProvider {
  readonly name = "mock";

  async generateScript(request: ScriptGenerationRequest): Promise<ScriptGenerationResult> {
    const scenes = [
      {
        title: `The ${request.era} Begins`,
        narration: `Millions of years ago, the ${request.era} period dawned on our planet. The air was thick and warm, and strange creatures roamed the land.`,
        imagePrompt: `Panoramic prehistoric landscape during the ${request.era} period, lush vegetation, dramatic sky, photorealistic, cinematic lighting`,
        durationHintMs: 15000,
      },
      {
        title: "Life Emerges",
        narration: `During this time, remarkable forms of life began to appear. Each one adapted to the unique conditions of the ${request.era} world.`,
        imagePrompt: `Detailed prehistoric creatures of the ${request.era} period in their natural habitat, soft lighting, educational illustration style`,
        durationHintMs: 15000,
      },
      {
        title: "A Changing World",
        narration: "But the Earth was always changing. Slowly, over millions of years, the world transformed into something new.",
        imagePrompt: `Time-lapse style geological transformation, tectonic plates shifting, ${request.era} transitioning, dramatic earth tones`,
        durationHintMs: 12000,
      },
    ];

    return {
      scenes,
      fullNarration: scenes.map((s) => s.narration).join(" "),
      provider: this.name,
    };
  }

  async generateImagePrompt(request: ImagePromptRequest): Promise<ImagePromptResult> {
    return {
      prompt: `${request.style ?? "Photorealistic"} illustration of: ${request.narration}. Setting: ${request.era} period. Cinematic composition, soft warm lighting, educational tone.`,
      negativePrompt: "text, watermark, modern objects, humans, cartoon style",
      provider: this.name,
    };
  }
}
