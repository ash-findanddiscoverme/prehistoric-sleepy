import { z } from "zod";
import { PROJECT_TONES, PROJECT_STATUSES, TRANSITION_TYPES, THEME_PRESETS, STYLE_PRESETS, AUDIO_TYPES, SCENE_STATUSES } from "@/types";

// ─── Project ────────────────────────────────────────────────────

export const createProjectSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  topic: z.string().max(5000).optional(),
  targetDurationMin: z.number().int().min(1).max(120).optional(),
  
  tone: z.enum(PROJECT_TONES).optional().default("calm"),
  themePreset: z.enum(THEME_PRESETS).optional().default("nature"),
  stylePreset: z.enum(STYLE_PRESETS).optional().default("photorealistic"),
});

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  topic: z.string().max(5000).optional(),
  targetDurationMin: z.number().int().min(1).max(120).optional(),
  
  tone: z.enum(PROJECT_TONES).optional(),
  themePreset: z.enum(THEME_PRESETS).optional(),
  stylePreset: z.enum(STYLE_PRESETS).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  statusNote: z.string().max(1000).optional(),
});

export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;

// ─── Scene ──────────────────────────────────────────────────────

export const createSceneSchema = z.object({
  title: z.string().min(1, "Scene title is required").max(200),
  narration: z.string().min(1, "Narration text is required").max(10000),
  summary: z.string().max(2000).optional(),
  visualBrief: z.string().max(2000).optional(),
  prompt: z.string().max(2000).optional(),
  negativePrompt: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
  startMs: z.number().int().min(0).optional(),
  endMs: z.number().int().min(0).optional(),
  sceneStatus: z.enum(SCENE_STATUSES).optional().default("planned"),
  transitionType: z.enum(TRANSITION_TYPES).optional().default("crossfade"),
});

export type CreateSceneSchema = z.infer<typeof createSceneSchema>;

export const updateSceneSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  narration: z.string().min(1).max(10000).optional(),
  summary: z.string().max(2000).optional(),
  visualBrief: z.string().max(2000).optional(),
  prompt: z.string().max(2000).optional(),
  negativePrompt: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
  startMs: z.number().int().min(0).optional(),
  endMs: z.number().int().min(0).optional(),
  sceneStatus: z.enum(SCENE_STATUSES).optional(),
  transitionType: z.enum(TRANSITION_TYPES).optional(),
});

export type UpdateSceneSchema = z.infer<typeof updateSceneSchema>;

// ─── Audio upload ───────────────────────────────────────────────

export const ACCEPTED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
] as const;

export const MAX_AUDIO_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

export const audioUploadMetaSchema = z.object({
  type: z.enum(AUDIO_TYPES),
  label: z.string().max(200).optional(),
});
