import path from "path";
import { getProject } from "@/lib/db/projects";
import {
  createRenderJob,
  startRenderJob,
  updateRenderPhase,
  completeRenderJob,
  failRenderJob,
} from "@/lib/db/render-jobs";
import { storage } from "@/lib/storage";
import type { VideoProps, SceneData } from "@/remotion/types";
import { calculateTotalFrames } from "@/remotion/types";
import { getPresetForScene, mapCameraMotion } from "@/remotion/motion-utils";
import { enqueueRender } from "@/lib/services/render-queue";
import { prisma } from "@/lib/db/prisma";

// ─── Types ───────────────────────────────────────────────────────

export type RenderQuality = "draft" | "production";

export interface TriggerRenderInput {
  projectId: string;
  quality?: RenderQuality;
}

export interface TriggerRenderResult {
  success: boolean;
  jobId?: string;
  error?: string;
}

// ─── Quality Presets ─────────────────────────────────────────────

const QUALITY_PRESETS: Record<RenderQuality, { width: number; height: number; fps: number; compositionId: string }> = {
  draft: { width: 1280, height: 720, fps: 24, compositionId: "NarratedVideo-Draft" },
  production: { width: 1920, height: 1080, fps: 30, compositionId: "NarratedVideo" },
};

// ─── Build Video Props ───────────────────────────────────────────

/**
 * Assemble VideoProps from project data and local storage paths.
 */
export async function buildVideoProps(
  projectId: string,
  quality: RenderQuality = "draft"
): Promise<VideoProps | null> {
  const project = await getProject(projectId);
  if (!project) return null;

  const preset = QUALITY_PRESETS[quality];

  // Find narration audio and resolve its absolute path
  const narrationAsset = project.audioAssets.find((a) => a.type === "narration");
  let audioPath: string | undefined;
  if (narrationAsset) {
      audioPath = "projects/" + project.slug + "/" + narrationAsset.storagePath;
  }

  // Sort scenes by section order, then scene order within each section
  const sortedScenes = [...project.scenes].sort((a, b) => {
    const secA = project.scriptSections.find((s) => s.id === a.scriptSectionId);
    const secB = project.scriptSections.find((s) => s.id === b.scriptSectionId);
    const secOrderA = secA?.order ?? 999;
    const secOrderB = secB?.order ?? 999;
    if (secOrderA !== secOrderB) return secOrderA - secOrderB;
    return a.order - b.order;
  });

  // Build scene data with resolved image paths using cumulative timing
  const scenes: SceneData[] = [];
  let cumulativeMs = 0;
  for (const scene of sortedScenes) {
    const image = scene.images.find((img) => img.status === "complete" && img.storagePath);
    let imagePath: string | undefined;
    if (image?.storagePath) {
      imagePath = "projects/" + project.slug + "/" + image.storagePath;
    }

    const sceneDuration = (scene.endMs ?? 30000) - (scene.startMs ?? 0);

    scenes.push({
      id: scene.id,
      order: scenes.length,
      title: scene.title,
      narration: scene.narration,
      imagePath,
      startMs: cumulativeMs,
      endMs: cumulativeMs + sceneDuration,
      motionPreset: getPresetForScene(scenes.length),
      transitionType: scene.transitionType,
    });

    cumulativeMs += sceneDuration;
  }

  const audioDurationMs = narrationAsset?.durationMs ?? 0;

  if (scenes.length > 0 && audioDurationMs > 0) {
    const lastSceneEnd = scenes[scenes.length - 1].endMs;
    const coverage = lastSceneEnd / audioDurationMs;
    console.log(
      `[Render] Scene coverage: ${scenes.length} scenes, ` +
      `last scene ends at ${lastSceneEnd}ms, audio is ${audioDurationMs}ms ` +
      `(${Math.round(coverage * 100)}% coverage)`
    );
    if (coverage < 0.8) {
      console.warn(
        `[Render] WARNING: Scenes only cover ${Math.round(coverage * 100)}% of audio. ` +
        `Re-plan scenes to fix timing alignment.`
      );
    }
  }

  return {
    projectId,
    title: project.title,
    tone: project.tone,
    audioPath,
    audioDurationMs,
    scenes,
    introDurationSec: 0,
    endingDurationSec: 5,
    fps: preset.fps,
    width: preset.width,
    height: preset.height,
    credits: "Created with Video Creator",
  };
}

// ─── Trigger Render ──────────────────────────────────────────────

/**
 * Create a render job and start the Remotion rendering process.
 *
 * This uses Remotion's programmatic API:
 * 1. Bundle the Remotion project
 * 2. Render media to a temp file
 * 3. Copy output into project storage
 * 4. Update the DB job record
 *
 * The render runs asynchronously — returns immediately with job ID.
 */
export async function triggerRender(
  input: TriggerRenderInput
): Promise<TriggerRenderResult> {
  const { projectId, quality = "draft" } = input;

  try {
    const project = await getProject(projectId);
    if (!project) {
      return { success: false, error: "Project not found" };
    }

    if (project.scenes.length === 0) {
      return { success: false, error: "No scenes to render" };
    }

    const preset = QUALITY_PRESETS[quality];

    // Create DB job record
    const job = await createRenderJob({
      projectId,
      format: "mp4",
      resolution: `${preset.width}x${preset.height}`,
      fps: preset.fps,
    });

    // Build video props
    const videoProps = await buildVideoProps(projectId, quality);
    if (!videoProps) {
      await failRenderJob(job.id, "Failed to build video props");
      return { success: false, jobId: job.id, error: "Failed to build video props" };
    }

    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H5", location: "src/lib/services/render-service.ts:142", message: "Render job prepared", data: { projectId, quality, sceneCount: videoProps.scenes.length, scenesWithImages: videoProps.scenes.filter((scene) => !!scene.imagePath).length, hasAudio: !!videoProps.audioPath, compositionId: preset.compositionId }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    // Store job metadata
    const metadata = {
      quality,
      compositionId: preset.compositionId,
      totalFrames: calculateTotalFrames(videoProps),
      sceneCount: videoProps.scenes.length,
      hasAudio: !!videoProps.audioPath,
    };

    // Start async render (fire and forget — the function updates the job)
    executeRender(job.id, project.slug, project.title, videoProps, preset.compositionId, metadata)
      .catch((err) => {
        console.error("Background render failed:", err);
      });

    return { success: true, jobId: job.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// ─── Execute Render (async background) ───────────────────────────

async function executeRender(
  jobId: string,
  projectSlug: string,
  projectTitle: string,
  videoProps: VideoProps,
  compositionId: string,
  metadata: Record<string, unknown>
): Promise<void> {
  try {
    await startRenderJob(jobId);
    await updateRenderPhase(jobId, 0.05, "Initializing render...");

    // Dynamic import of Remotion APIs (server-only, heavy deps)
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia, selectComposition } = await import("@remotion/renderer");

    // 1. Bundle the Remotion project
    await updateRenderPhase(jobId, 0.1, "Bundling Remotion project...");
    const entryPoint = path.resolve(process.cwd(), "src/remotion/index.ts");
    const bundleLocation = await bundle({
      entryPoint,
      publicDir: path.resolve(process.cwd(), "data"),
      // Remotion bundler config
      webpackOverride: (config) => config,
    });

    await updateRenderPhase(jobId, 0.2, "Bundle complete. Preparing composition...");

    // 2. Select composition and compute metadata
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: compositionId,
      inputProps: videoProps,
    });

    await updateRenderPhase(jobId, 0.25, "Composition ready. Starting frame render...");

    // 3. Render to a temp file
    const fs = await import("fs");
    const os = await import("os");
    const outputPath = path.join(
      os.tmpdir(),
      `video-render-${jobId}.mp4`
    );

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outputPath,
      inputProps: videoProps,
      concurrency: 4,
      timeoutInMilliseconds: 600000,
      onProgress: ({ progress }) => {
        const scaledProgress = 0.25 + progress * 0.65;
        const pct = Math.round(progress * 100);
        updateRenderPhase(jobId, scaledProgress, `Rendering frames... (${pct}%)`).catch(() => {});
      },
    });

    await updateRenderPhase(jobId, 0.9, "Frames complete. Encoding final video...");

    // 4. Read output and store in project storage
    const outputBuffer = fs.readFileSync(outputPath);
    await completeRenderJob(jobId, projectSlug, projectTitle, outputBuffer, "mp4");

    // 5. Clean up temp file
    try {
      fs.unlinkSync(outputPath);
    } catch {
      // Ignore cleanup errors
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Render failed";
    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H2", location: "src/lib/services/render-service.ts:239", message: "Render execution failed", data: { jobId, compositionId, error: errorMsg }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion
    console.error("Render error:", errorMsg);
    await failRenderJob(jobId, errorMsg).catch(() => {});
  }
}

// ─── Render Single Section ─────────────────────────────────────────────

export async function renderSection(
  input: { projectId: string; sectionId: string; quality?: RenderQuality }
): Promise<TriggerRenderResult> {
  const { projectId, sectionId, quality = "draft" } = input;

  try {
    const project = await getProject(projectId);
    if (!project) return { success: false, error: "Project not found" };

    const section = project.scriptSections.find((s) => s.id === sectionId);
    if (!section) return { success: false, error: "Section not found" };

    const sectionScenes = project.scenes.filter((s) => s.scriptSectionId === sectionId);
    if (sectionScenes.length === 0) return { success: false, error: "No scenes in this section" };

    const preset = QUALITY_PRESETS[quality];

    const audioAsset = section.audioAssetId
      ? project.audioAssets.find((a) => a.id === section.audioAssetId)
      : null;

    let audioPath: string | undefined;
    if (audioAsset) {
      audioPath = "projects/" + project.slug + "/" + audioAsset.storagePath;
    }

    const scenes: SceneData[] = [];
    let cumulativeMs = 0;

    const sortedScenes = [...sectionScenes].sort((a, b) => a.order - b.order);

    for (const scene of sortedScenes) {
      const image = scene.images.find((img) => img.status === "complete" && img.storagePath);
      let imagePath: string | undefined;
      if (image?.storagePath) {
        imagePath = "projects/" + project.slug + "/" + image.storagePath;
      }

      const sceneDuration = (scene.endMs ?? 30000) - (scene.startMs ?? 0);
      const motionPreset = mapCameraMotion(scene.cameraMotion) || "slow-zoom-in";

      scenes.push({
        id: scene.id,
        order: scenes.length,
        title: scene.title,
        narration: scene.narration,
        imagePath,
        startMs: cumulativeMs,
        endMs: cumulativeMs + sceneDuration,
        motionPreset,
        transitionType: scene.transitionType,
      });
      cumulativeMs += sceneDuration;
    }

    const audioDurationMs = (audioAsset?.durationMs && audioAsset.durationMs > 0) ? audioAsset.durationMs : cumulativeMs;

    if (audioDurationMs > cumulativeMs && scenes.length > 0) {
      const lastScene = scenes[scenes.length - 1];
      lastScene.endMs = audioDurationMs;
    }

    const videoProps: VideoProps = {
      projectId,
      title: section.title,
      tone: project.tone,
      audioPath,
      audioDurationMs,
      scenes,
      introDurationSec: 0,
      endingDurationSec: 0,
      fps: preset.fps,
      width: preset.width,
      height: preset.height,
    };

    const job = await createRenderJob({
      projectId,
      format: "mp4",
      resolution: preset.width + "x" + preset.height,
      fps: preset.fps,
    });

    enqueueRender(async () => {
      await executeRender(
        job.id,
        project.slug,
        section.title,
        videoProps,
        preset.compositionId,
        { quality, sectionId, sceneCount: scenes.length }
      );

      await prisma.scriptSection.update({
        where: { id: sectionId },
        data: { videoPath: "renders/render-" + job.id + ".mp4" },
      });
    }).catch((err) => {
      console.error("Section render failed:", err);
    });

    return { success: true, jobId: job.id };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
