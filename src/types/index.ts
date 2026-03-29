// ─── Domain enums ───────────────────────────────────────────────

export const PROJECT_STATUSES = [
  "draft",
  "scripting",
  "generating",
  "rendering",
  "complete",
  "error",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_TONES = ["calm", "dramatic", "educational", "storytelling", "energetic"] as const;
export type ProjectTone = (typeof PROJECT_TONES)[number];

export const THEME_PRESETS = [
  "nature",
  "urban",
  "fantasy",
  "sci-fi",
  "documentary",
  "abstract",
  "vintage",
  "minimalist",
  "custom",
] as const;
export type ThemePreset = (typeof THEME_PRESETS)[number];

export const STYLE_PRESETS = [
  "photorealistic",
  "watercolor-illustration",
  "oil-painting",
  "digital-art",
  "anime",
  "cinematic-4k",
  "custom",
] as const;
export type StylePreset = (typeof STYLE_PRESETS)[number];

export const AUDIO_TYPES = ["narration", "music", "sfx"] as const;
export type AudioType = (typeof AUDIO_TYPES)[number];

export const IMAGE_STATUSES = [
  "pending",
  "generating",
  "complete",
  "failed",
] as const;
export type ImageStatus = (typeof IMAGE_STATUSES)[number];

export const RENDER_STATUSES = [
  "queued",
  "rendering",
  "complete",
  "failed",
] as const;
export type RenderStatus = (typeof RENDER_STATUSES)[number];

export const TRANSITION_TYPES = ["crossfade", "cut", "fade-to-black"] as const;
export type TransitionType = (typeof TRANSITION_TYPES)[number];

export const SCENE_STATUSES = [
  "planned",
  "prompt_ready",
  "generating",
  "complete",
] as const;
export type SceneStatus = (typeof SCENE_STATUSES)[number];

// ─── DTOs (decoupled from Prisma for use in client components) ──

export interface ProjectSummary {
  id: string;
  title: string;
  slug: string;
  
  status: ProjectStatus;
  tone: ProjectTone;
  themePreset: ThemePreset;
  stylePreset: StylePreset;
  sceneCount: number;
  imageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  
  status: ProjectStatus;
  statusNote: string | null;
  tone: ProjectTone;
  themePreset: ThemePreset;
  stylePreset: StylePreset;
  durationMs: number | null;
  topic: string | null;
  targetDurationMin: number | null;
  scriptStatus: string;
  voiceId: string | null;
  voiceSpeed: number | null;
  createdAt: string;
  updatedAt: string;
  scriptSections: ScriptSectionDTO[];
  scenes: SceneDTO[];
  transcript: TranscriptDTO | null;
  audioAssets: AudioAssetDTO[];
  renderJobs: RenderJobDTO[];
}

export interface ScriptSectionDTO {
  id: string;
  order: number;
  title: string;
  summary: string | null;
  content: string | null;
  targetWords: number | null;
  audioAssetId: string | null;
  narrationVerified: boolean;
  videoPath: string | null;
  sceneCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SceneDTO {
  id: string;
  order: number;
  title: string;
  narration: string;
  summary: string | null;
  visualBrief: string | null;
  prompt: string | null;
  negativePrompt: string | null;
  notes: string | null;
  startMs: number | null;
  endMs: number | null;
  sceneStatus: SceneStatus;
  transitionType: string;
  shotType: string | null;
  scenePurpose: string | null;
  importanceScore: number | null;
  cameraMotion: string | null;
  emotionalTone: string | null;
  continuityNote: string | null;
  scriptSectionId: string | null;
  images: GeneratedImageDTO[];
}

export const TRANSCRIPTION_STATUSES = [
  "idle",
  "transcribing",
  "completed",
  "failed",
] as const;
export type TranscriptionStatus = (typeof TRANSCRIPTION_STATUSES)[number];

export interface TranscriptDTO {
  id: string;
  fullText: string;
  provider: string | null;
  version: number;
  storagePath: string | null;
  wordTimings: WordTimingDTO[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface WordTimingDTO {
  word: string;
  startMs: number;
  endMs: number;
}

export interface AudioAssetDTO {
  id: string;
  type: AudioType;
  filename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number | null;
  durationMs: number | null;
  label: string | null;
  createdAt: string;
}

export interface GeneratedImageDTO {
  id: string;
  prompt: string;
  provider: string | null;
  storagePath: string | null;
  url: string | null;
  mimeType: string;
  width: number | null;
  height: number | null;
  status: ImageStatus;
  error: string | null;
  createdAt: string;
}

export interface RenderJobDTO {
  id: string;
  status: RenderStatus;
  progress: number;
  outputPath: string | null;
  exportPath: string | null;
  format: string;
  resolution: string;
  fps: number;
  error: string | null;
  metadata: string | null;
  createdAt: string;
}

// ─── Form / input types ─────────────────────────────────────────

export interface CreateProjectInput {
  title: string;
  description?: string;
  topic?: string;
  targetDurationMin?: number;
  
  tone?: ProjectTone;
  themePreset?: ThemePreset;
  stylePreset?: StylePreset;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  
  tone?: ProjectTone;
  themePreset?: ThemePreset;
  stylePreset?: StylePreset;
  status?: ProjectStatus;
  statusNote?: string;
}

export interface CreateSceneInput {
  title: string;
  narration: string;
  summary?: string;
  visualBrief?: string;
  prompt?: string;
  negativePrompt?: string;
  notes?: string;
  startMs?: number;
  endMs?: number;
  sceneStatus?: SceneStatus;
  transitionType?: TransitionType;
}

export interface UpdateSceneInput {
  title?: string;
  narration?: string;
  summary?: string;
  visualBrief?: string;
  prompt?: string;
  negativePrompt?: string;
  notes?: string;
  startMs?: number;
  endMs?: number;
  sceneStatus?: SceneStatus;
  transitionType?: TransitionType;
}
