import type { ProjectStatus } from "@/types";

/**
 * Valid status transitions for a project.
 *
 * Enforces that projects move through the pipeline in order,
 * with escape hatches to "error" from any active state and
 * recovery back to the previous step.
 */
const VALID_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  draft:      ["scripting", "error"],
  scripting:  ["generating", "draft", "error"],
  generating: ["rendering", "scripting", "error"],
  rendering:  ["complete", "generating", "error"],
  complete:   ["draft"],           // allow re-processing from scratch
  error:      ["draft", "scripting", "generating", "rendering"], // recover to any step
};

/** Check whether moving from `current` to `next` is allowed */
export function canTransition(
  current: ProjectStatus,
  next: ProjectStatus
): boolean {
  return VALID_TRANSITIONS[current]?.includes(next) ?? false;
}

/** Throw if a status transition is not allowed */
export function assertTransition(
  current: ProjectStatus,
  next: ProjectStatus
): void {
  if (!canTransition(current, next)) {
    throw new Error(
      `Invalid status transition: "${current}" → "${next}". ` +
        `Allowed: [${VALID_TRANSITIONS[current]?.join(", ") ?? "none"}]`
    );
  }
}

/** Human-readable label for each status */
export const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: "Draft",
  scripting: "Scripting",
  generating: "Generating Assets",
  rendering: "Rendering Video",
  complete: "Complete",
  error: "Error",
};

/** Ordered pipeline steps (excluding error) for progress display */
export const PIPELINE_STEPS: ProjectStatus[] = [
  "draft",
  "scripting",
  "generating",
  "rendering",
  "complete",
];

/** Get the 0-based index of the current step in the pipeline */
export function pipelineStepIndex(status: ProjectStatus): number {
  const idx = PIPELINE_STEPS.indexOf(status);
  return idx >= 0 ? idx : -1;
}

/** Calculate pipeline completion as a 0-1 fraction */
export function pipelineProgress(status: ProjectStatus): number {
  const idx = pipelineStepIndex(status);
  if (idx < 0) return 0;
  return idx / (PIPELINE_STEPS.length - 1);
}
