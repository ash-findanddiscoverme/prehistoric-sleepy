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
