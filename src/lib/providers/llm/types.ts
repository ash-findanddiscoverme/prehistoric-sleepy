// ─── LLM Provider Interface ──────────────────────────────────────
// Adapter pattern matching the transcription + storage providers.

/** A single planned scene from the LLM */
export interface PlannedScene {
  index: number;
  title: string;
  narration: string; // the narration text for this scene
  summary: string; // brief description of scene content
  visualBrief: string; // visual description for image generation context
  startMs: number;
  endMs: number;
}

/** Input for scene planning */
export interface ScenePlanInput {
  transcript: string;
  
  tone: string;
  themePreset: string;
  stylePreset: string;
  /** Word-level timings for accurate scene boundary splitting */
  wordTimings?: { word: string; startMs: number; endMs: number }[];
  /** Target scene duration range in milliseconds */
  targetDurationMs?: { min: number; max: number };
}

/** Result from scene planning */
export interface ScenePlanResult {
  scenes: PlannedScene[];
  provider: string;
}

/** Input for image prompt generation */
export interface ImagePromptInput {
  narration: string;
  summary: string;
  visualBrief: string;
  
  tone: string;
  themePreset: string;
  stylePreset: string;
  /** Previous scene's visual brief for continuity */
  previousVisualBrief?: string;
}

/** Result from image prompt generation */
export interface ImagePromptResult {
  prompt: string;
  negativePrompt: string;
  provider: string;
}

/** The LLM provider interface — all adapters must implement this */
export interface LLMProvider {
  readonly name: string;

  /** Split a transcript into timed scenes with summaries */
  planScenes(input: ScenePlanInput): Promise<ScenePlanResult>;

  /** Generate an image prompt for a single scene */
  generateImagePrompt(input: ImagePromptInput): Promise<ImagePromptResult>;
}

export type ShotType =
  | "extreme-wide"
  | "wide"
  | "medium"
  | "close-up"
  | "extreme-close"
  | "aerial"
  | "low-angle"
  | "pov"
  | "abstract";

export type ScenePurpose =
  | "establishing"
  | "narrative"
  | "emotional"
  | "detail"
  | "transition"
  | "climax"
  | "reflection";

export interface CinematicScene {
  index: number;
  title: string;
  narration: string;
  startWordIndex: number;
  endWordIndex: number;
  purpose: ScenePurpose;
  shotType: ShotType;
  visualFocus: string;
  environmentDesc: string;
  lightingDesc: string;
  cameraMotion: string;
  emotionalTone: string;
  importanceScore: number;
  prompt: string;
  negativePrompt: string;
  continuityNote: string;
}

export interface CinematicPlanInput {
  narration: string;
  sectionTitle: string;
  sectionSummary: string;
  overallTopic: string;
  tone: string;
  stylePreset: string;
  wordTimings: { word: string; startMs: number; endMs: number }[];
  previousSectionSummary?: string;
  nextSectionSummary?: string;
}

export interface CinematicPlanResult {
  scenes: CinematicScene[];
  provider: string;
}
