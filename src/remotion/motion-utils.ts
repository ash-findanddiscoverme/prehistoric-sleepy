export type MotionPreset =
  | "slow-zoom-in"
  | "slow-zoom-out"
  | "pan-left"
  | "pan-right"
  | "drift-up"
  | "static";

const PRESET_SEQUENCE: MotionPreset[] = [
  "slow-zoom-in",
  "pan-left",
  "drift-up",
  "slow-zoom-out",
  "pan-right",
];

export function getPresetForScene(sceneIndex: number): MotionPreset {
  return PRESET_SEQUENCE[sceneIndex % PRESET_SEQUENCE.length];
}


export function mapCameraMotion(cameraMotion: string | null | undefined): MotionPreset {
  if (!cameraMotion) return "slow-zoom-in";
  const lower = cameraMotion.toLowerCase();

  if (lower.includes("zoom in") || lower.includes("push") || lower.includes("dolly forward") || lower.includes("dolly in")) return "slow-zoom-in";
  if (lower.includes("zoom out") || lower.includes("pull") || lower.includes("dolly back") || lower.includes("dolly out")) return "slow-zoom-out";
  if (lower.includes("pan left")) return "pan-left";
  if (lower.includes("pan right")) return "pan-right";
  if (lower.includes("drift") || lower.includes("tilt") || lower.includes("rise") || lower.includes("crane")) return "drift-up";
  if (lower.includes("static") || lower.includes("tripod") || lower.includes("locked") || lower.includes("fixed")) return "static";

  return "slow-zoom-in";
}
