import { llmProvider } from "@/lib/providers/llm";
import { getProject } from "@/lib/db/projects";
import { createManyScenes } from "@/lib/db/scenes";
import type { CreateSceneInput, WordTimingDTO } from "@/types";

// ─── Types ───────────────────────────────────────────────────────

export interface PlanScenesInput {
  projectId: string;
}

export interface PlanScenesResult {
  success: boolean;
  sceneCount: number;
  provider: string;
  error?: string;
}

// ─── Service ─────────────────────────────────────────────────────

/**
 * Plan scenes for a project from its transcript.
 * 1. Reads the project + transcript
 * 2. Calls LLM provider to split into scenes
 * 3. Persists scenes to DB (replaces existing)
 */
export async function planScenes(
  input: PlanScenesInput
): Promise<PlanScenesResult> {
  const { projectId } = input;

  try {
    const project = await getProject(projectId);
    if (!project) {
      return { success: false, sceneCount: 0, provider: "", error: "Project not found" };
    }

    if (!project.transcript) {
      return {
        success: false,
        sceneCount: 0,
        provider: "",
        error: "No transcript available. Transcribe audio first.",
      };
    }

    const wordTimings = project.transcript.wordTimings as WordTimingDTO[] | undefined;
    if (!wordTimings || wordTimings.length < 1) {
      return {
        success: false,
        sceneCount: 0,
        provider: "",
        error: "No word timings available. Re-transcribe the audio.",
      };
    }

    const scenes = splitIntoScenes(wordTimings, 10_000, 30_000);

    const sceneInputs: CreateSceneInput[] = scenes.map((s, i) => ({
      title: "Scene " + (i + 1),
      narration: s.narration,
      startMs: s.startMs,
      endMs: s.endMs,
      sceneStatus: "planned",
      transitionType: "crossfade",
    }));

    await createManyScenes(projectId, sceneInputs);

    return {
      success: true,
      sceneCount: scenes.length,
      provider: "deterministic",
    };
  } catch (err) {
    return {
      success: false,
      sceneCount: 0,
      provider: "",
      error: err instanceof Error ? err.message : "Unknown error during scene planning",
    };
  }
}

interface SceneChunk {
  narration: string;
  startMs: number;
  endMs: number;
}

function isSentenceEnd(word: string): boolean {
  const trimmed = word.trim();
  if (trimmed.length < 1) return false;
  const last = trimmed[trimmed.length - 1];
  return last === "." || last === "!" || last === "?";
}

function splitIntoScenes(
  words: WordTimingDTO[],
  minMs: number,
  maxMs: number
): SceneChunk[] {
  const scenes: SceneChunk[] = [];
  let sceneStart = 0;

  while (sceneStart < words.length) {
    const sceneStartMs = words[sceneStart].startMs;
    let bestBreak = -1;

    for (let i = sceneStart; i < words.length; i++) {
      const elapsed = words[i].endMs - sceneStartMs;

      if (elapsed >= minMs && isSentenceEnd(words[i].word)) {
        bestBreak = i;
      }

      if (elapsed >= maxMs) {
        break;
      }
    }

    if (bestBreak < 0) {
      let lastInRange = sceneStart;
      for (let i = sceneStart; i < words.length; i++) {
        if (words[i].endMs - sceneStartMs <= maxMs) {
          lastInRange = i;
        } else {
          break;
        }
      }
      bestBreak = lastInRange;
    }

    if (bestBreak <= sceneStart && sceneStart < words.length - 1) {
      bestBreak = Math.min(sceneStart + 10, words.length - 1);
    }

    const sceneWords = words.slice(sceneStart, bestBreak + 1);
    scenes.push({
      narration: sceneWords.map((w) => w.word).join(" "),
      startMs: sceneWords[0].startMs,
      endMs: sceneWords[sceneWords.length - 1].endMs,
    });

    sceneStart = bestBreak + 1;
  }

  return scenes;
}


/**
 * Generate image prompts for all scenes in a project.
 * Updates each scene with prompt + negativePrompt + status.
 */
export async function generateImagePrompts(
  projectId: string
): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const project = await getProject(projectId);
    if (!project) {
      return { success: false, count: 0, error: "Project not found" };
    }

    if (project.scenes.length === 0) {
      return { success: false, count: 0, error: "No scenes to generate prompts for" };
    }

    // Import updateScene dynamically to avoid circular deps
    const { updateScene } = await import("@/lib/db/scenes");

    let count = 0;
    let previousVisualBrief: string | undefined;

    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H4", location: "src/lib/services/scene-planning-service.ts:115", message: "Image prompt generation started", data: { projectId, provider: llmProvider.name, sceneCount: project.scenes.length }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    for (const scene of project.scenes) {
      const result = await llmProvider.generateImagePrompt({
        narration: scene.narration,
        summary: scene.summary ?? "",
        visualBrief: scene.visualBrief ?? "",
        
        tone: project.tone,
        themePreset: project.themePreset,
        stylePreset: project.stylePreset,
        previousVisualBrief,
      });

      await updateScene(scene.id, {
        prompt: result.prompt,
        negativePrompt: result.negativePrompt,
        sceneStatus: "prompt_ready",
      });

      previousVisualBrief = scene.visualBrief ?? undefined;
      count++;
    }

    return { success: true, count };
  } catch (err) {
    return {
      success: false,
      count: 0,
      error: err instanceof Error ? err.message : "Unknown error during prompt generation",
    };
  }
}

export async function regenerateScenePrompt(
  projectId: string,
  sceneId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const project = await getProject(projectId);
    if (!project) {
      return { success: false, error: "Project not found" };
    }

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) {
      return { success: false, error: "Scene not found" };
    }

    const { updateScene } = await import("@/lib/db/scenes");

    const prevScene = project.scenes.find((s) => s.order === scene.order - 1);
    const previousVisualBrief = prevScene?.visualBrief ?? undefined;

    const result = await llmProvider.generateImagePrompt({
      narration: scene.narration,
      summary: scene.summary ?? "",
      visualBrief: scene.visualBrief ?? "",
      tone: project.tone,
      themePreset: project.themePreset,
      stylePreset: project.stylePreset,
      previousVisualBrief,
    });

    await updateScene(sceneId, {
      prompt: result.prompt,
      negativePrompt: result.negativePrompt,
      sceneStatus: "prompt_ready",
    });

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
