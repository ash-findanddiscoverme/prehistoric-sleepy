import { z } from "zod";
import type { MotionPreset } from "./components/motion-presets";

// ─── Composition Props Schema ────────────────────────────────────
// Defines all data needed to render a narrated video.
// Uses Zod for Remotion's schema validation.

export const sceneDataSchema = z.object({
  id: z.string(),
  order: z.number(),
  title: z.string(),
  narration: z.string(),
  /** Absolute path to the scene image on disk */
  imagePath: z.string().optional(),
  startMs: z.number(),
  endMs: z.number(),
  motionPreset: z.string().default("slow-zoom-in"),
  transitionType: z.string().default("crossfade"),
});

export type SceneData = z.infer<typeof sceneDataSchema>;

export const videoPropsSchema = z.object({
  projectId: z.string(),
  title: z.string(),
  tone: z.string(),
  /** Absolute path to the narration audio file on disk */
  audioPath: z.string().optional(),
  audioDurationMs: z.number().default(0),
  scenes: z.array(sceneDataSchema),
  /** Duration of the intro card in seconds */
  introDurationSec: z.number().default(4),
  /** Duration of the ending card in seconds */
  endingDurationSec: z.number().default(5),
  fps: z.number().default(30),
  width: z.number().default(1920),
  height: z.number().default(1080),
  credits: z.string().optional(),
});

export type VideoProps = z.infer<typeof videoPropsSchema>;

// ─── Frame Calculation Helpers ───────────────────────────────────

export function secToFrames(sec: number, fps: number): number {
  return Math.round(sec * fps);
}

export function msToFrames(ms: number, fps: number): number {
  return Math.round((ms / 1000) * fps);
}

/** Calculate total composition duration in frames */
export function calculateTotalFrames(props: VideoProps): number {
  const fps = props.fps;
  const introFrames = secToFrames(props.introDurationSec, fps);
  const endingFrames = secToFrames(props.endingDurationSec, fps);
  const audioFrames = props.audioDurationMs > 0
    ? msToFrames(props.audioDurationMs, fps)
    : props.scenes.length > 0
      ? msToFrames(props.scenes[props.scenes.length - 1].endMs, fps)
      : 0;
  return introFrames + audioFrames + endingFrames;
}