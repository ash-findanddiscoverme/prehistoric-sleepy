import type { CinematicScene, ShotType } from "./types";

export interface VariationIssue {
  sceneIndex: number;
  issue: string;
  suggestedShotType?: ShotType;
}

const WIDE_SHOTS: ShotType[] = ["extreme-wide", "wide", "aerial"];
const CLOSE_SHOTS: ShotType[] = ["close-up", "extreme-close"];
const ALL_SHOTS: ShotType[] = [
  "extreme-wide", "wide", "medium", "close-up", "extreme-close",
  "aerial", "low-angle", "pov", "abstract",
];

export function checkVariation(scenes: CinematicScene[]): VariationIssue[] {
  const issues: VariationIssue[] = [];

  for (let i = 2; i < scenes.length; i++) {
    if (scenes[i].shotType === scenes[i-1].shotType && scenes[i].shotType === scenes[i-2].shotType) {
      const alts = ALL_SHOTS.filter((t) => t !== scenes[i].shotType);
      issues.push({
        sceneIndex: i,
        issue: "Three consecutive " + scenes[i].shotType + " shots",
        suggestedShotType: alts[i % alts.length],
      });
    }
  }

  for (let start = 0; start < scenes.length; start += 5) {
    const chunk = scenes.slice(start, Math.min(start + 5, scenes.length));
    const hasClose = chunk.some((s) => CLOSE_SHOTS.includes(s.shotType));
    if (!hasClose && chunk.length >= 3) {
      issues.push({
        sceneIndex: start + Math.floor(chunk.length / 2),
        issue: "No close-up in 5-scene block",
        suggestedShotType: "close-up",
      });
    }
  }

  const hasWide = scenes.some((s) => WIDE_SHOTS.includes(s.shotType));
  if (!hasWide && scenes.length >= 2) {
    issues.push({
      sceneIndex: 0,
      issue: "No wide or aerial shot in section",
      suggestedShotType: "extreme-wide",
    });
  }

  return issues;
}

export function applyVariationFixes(scenes: CinematicScene[], issues: VariationIssue[]): CinematicScene[] {
  const fixed = scenes.map((s) => ({ ...s }));
  for (const issue of issues) {
    if (issue.sceneIndex >= 0 && issue.sceneIndex < fixed.length && issue.suggestedShotType) {
      fixed[issue.sceneIndex] = { ...fixed[issue.sceneIndex], shotType: issue.suggestedShotType };
    }
  }
  return fixed;
}
