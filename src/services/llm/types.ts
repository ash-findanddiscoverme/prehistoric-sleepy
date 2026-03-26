/**
 * Provider adapter interface for LLM-based prompt generation.
 *
 * Used to generate narration scripts, image prompts, and scene breakdowns
 * from high-level project descriptions.
 */

export interface SceneBreakdown {
  title: string;
  narration: string;
  imagePrompt: string;
  durationHintMs: number;
}

export interface ScriptGenerationRequest {
  projectTitle: string;
  era: string;
  description?: string;
  targetDurationMs?: number;
  tone?: "calm" | "educational" | "storytelling";
}

export interface ScriptGenerationResult {
  scenes: SceneBreakdown[];
  fullNarration: string;
  provider: string;
}

export interface ImagePromptRequest {
  sceneTitle: string;
  narration: string;
  era: string;
  style?: string;
}

export interface ImagePromptResult {
  prompt: string;
  negativePrompt?: string;
  provider: string;
}

export interface LLMProvider {
  readonly name: string;

  /** Generate a full script broken into scenes from a project description */
  generateScript(request: ScriptGenerationRequest): Promise<ScriptGenerationResult>;

  /** Refine or generate an image prompt for a specific scene */
  generateImagePrompt(request: ImagePromptRequest): Promise<ImagePromptResult>;
}
