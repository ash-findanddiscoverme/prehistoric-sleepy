import path from "path";
import { getProject } from "@/lib/db/projects";
import {
  createRenderJob,
  startRenderJob,
  updateRenderProgress,
  completeRenderJob,
  failRenderJob,
} from "@/lib/db/render-jobs";
import { storage } from "@/lib/storage";
import type { VideoProps, SceneData } from "@/remotion/types";
import { calculateTotalFrames } from "@/remotion/types";
import { getPresetForScene } from "@/remotion/motion-utils";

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
      const absAudioPath = storage.resolveAbsolutePath(project.slug, narrationAsset.storagePath);
      try {
        const fs = await import('fs');
        const audioBuffer = fs.readFileSync(absAudioPath);
        const audioExt = narrationAsset.storagePath.split('.').pop()?.toLowerCase() || 'mp3';
        const audioMime = audioExt === 'mp3' ? 'audio/mpeg' : 'audio/' + audioExt;
        audioPath = 'data:' + audioMime + ';base64,' + audioBuffer.toString('base64');
      } catch (e) {
        console.error('Failed to read audio:', absAudioPath, e);
      }
  }

  // Build scene data with resolved image paths
  const scenes: SceneData[] = [];
  for (const scene of project.scenes) {
    // Find the first complete image for this scene
    const image = scene.images.find((img) => img.status === "complete" && img.storagePath);
    let imagePath: string | undefined;
    if (image?.storagePath) {
      const absPath = storage.resolveAbsolutePath(project.slug, image.storagePath);
      try {
        const fs = await import('fs');
        const imgBuffer = fs.readFileSync(absPath);
        const ext = image.storagePath.split('.').pop()?.toLowerCase() || 'png';
        const mime = ext === 'jpg' ? 'image/jpeg' : 'image/' + ext;
        imagePath = 'data:' + mime + ';base64,' + imgBuffer.toString('base64');
      } catch (e) {
        console.error('Failed to read img:', absPath, e);
      }
    }

    scenes.push({
      id: scene.id,
      order: scene.order,
      title: scene.title,
      narration: scene.narration,
      imagePath,
      startMs: scene.startMs ?? scene.order * 30000,
      endMs: scene.endMs ?? (scene.order + 1) * 30000,
      motionPreset: getPresetForScene(scene.order),
      transitionType: scene.transitionType,
    });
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
    await updateRenderProgress(jobId, 0.05);

    // Dynamic import of Remotion APIs (server-only, heavy deps)
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia, selectComposition } = await import("@remotion/renderer");

    // 1. Bundle the Remotion project
    await updateRenderProgress(jobId, 0.1);
    const entryPoint = path.resolve(process.cwd(), "src/remotion/index.ts");
    const bundleLocation = await bundle({
      entryPoint,
      publicDir: path.resolve(process.cwd(), "data"),
      // Remotion bundler config
      webpackOverride: (config) => config,
    });

    await updateRenderProgress(jobId, 0.2);

    // 2. Select composition and compute metadata
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: compositionId,
      inputProps: videoProps,
    });

    await updateRenderProgress(jobId, 0.25);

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
      onProgress: ({ progress }) => {
        // Map render progress to 0.25-0.9 range
        const scaledProgress = 0.25 + progress * 0.65;
        updateRenderProgress(jobId, scaledProgress).catch(() => {});
      },
    });

    await updateRenderProgress(jobId, 0.9);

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
