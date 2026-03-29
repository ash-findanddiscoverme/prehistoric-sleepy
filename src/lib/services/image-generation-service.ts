import { imageGenProvider, getImageProvider } from "@/lib/providers/image-gen";
import { storage, sceneImageFilename } from "@/lib/storage";
import { getProject } from "@/lib/db/projects";
import { updateScene } from "@/lib/db/scenes";
import { createImage, updateImage } from "@/lib/db/images";

// ─── Types ───────────────────────────────────────────────────────

export interface GenerateSceneImagesInput {
  projectId: string;
  sceneId: string;
  /** Number of images to generate per scene (default 1) */
  count?: number;
  providerOverride?: string;
}

export interface GenerateSceneImagesResult {
  success: boolean;
  imageCount: number;
  provider: string;
  error?: string;
}

export interface GenerateAllImagesInput {
  projectId: string;
  /** Number of images per scene (default 1) */
  countPerScene?: number;
}

export interface GenerateAllImagesResult {
  success: boolean;
  totalImages: number;
  scenesProcessed: number;
  provider: string;
  errors: { sceneId: string; error: string }[];
}

// ─── Single Scene Generation ─────────────────────────────────────

/**
 * Generate image(s) for a single scene.
 * 1. Validates scene has a prompt
 * 2. Sets scene status to "generating"
 * 3. Calls image gen provider
 * 4. Saves images to local storage
 * 5. Creates GeneratedImage records
 * 6. Sets scene status to "complete"
 */
export async function generateSceneImages(
  input: GenerateSceneImagesInput
): Promise<GenerateSceneImagesResult> {
  const { projectId, sceneId, count = 1 } = input;

  try {
    const project = await getProject(projectId);
    if (!project) {
      return { success: false, imageCount: 0, provider: "", error: "Project not found" };
    }

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) {
      return { success: false, imageCount: 0, provider: "", error: "Scene not found" };
    }

    if (!scene.prompt) {
      return {
        success: false,
        imageCount: 0,
        provider: "",
        error: "Scene has no image prompt. Generate prompts first.",
      };
    }

    // Set scene status to generating
    await updateScene(sceneId, { sceneStatus: "generating" });


    // Call provider
    const provider = input.providerOverride ? getImageProvider(input.providerOverride) : imageGenProvider;
    console.log("[ImageGen] Provider:", provider.name, "requested:", input.providerOverride ?? "default");

    const result = await provider.generate({
      prompt: scene.prompt,
      negativePrompt: scene.negativePrompt ?? undefined,
      width: 1280,
      height: 720,
      count,
    });

    // Save each image to storage and create DB records
    let savedCount = 0;
    for (let i = 0; i < result.images.length; i++) {
      const img = result.images[i];
      const ext = img.mimeType === "image/svg+xml" ? "svg" : "png";
      const filename = sceneImageFilename(scene.order, Date.now() + i, ext);
      const relativePath = `images/${filename}`;

      try {
        // Write to local storage
        const writeResult = await storage.writeFile(project.slug, {
          relativePath,
          content: img.data,
          mimeType: img.mimeType,
        });

        // Create DB record
        await createImage({
          projectId,
          sceneId,
          prompt: scene.prompt,
          negativePrompt: scene.negativePrompt ?? undefined,
          provider: result.provider,
          storagePath: relativePath,
          mimeType: img.mimeType,
          width: img.width,
          height: img.height,
          sizeBytes: writeResult.sizeBytes,
          status: "complete",
          metadata: img.metadata ? JSON.stringify(img.metadata) : undefined,
        });

        savedCount++;
      } catch (err) {
    console.error("[ImageGen] Generation error:", err instanceof Error ? err.message : String(err));
        // Create a failed record
        await createImage({
          projectId,
          sceneId,
          prompt: scene.prompt,
          provider: result.provider,
          status: "failed",
          error: err instanceof Error ? err.message : "Failed to save image",
        });
      }
    }

    // Update scene status
    await updateScene(sceneId, {
      sceneStatus: savedCount > 0 ? "complete" : "prompt_ready",
    });

    return {
      success: savedCount > 0,
      imageCount: savedCount,
      provider: result.provider,
      ...(savedCount === 0 && { error: "All images failed to save" }),
    };
  } catch (err) {
    // Reset scene status on error
    try {
      await updateScene(sceneId, { sceneStatus: "prompt_ready" });
    } catch {
      // Ignore secondary error
    }

    return {
      success: false,
      imageCount: 0,
      provider: "",
      error: err instanceof Error ? err.message : "Unknown error during image generation",
    };
  }
}

// ─── All Scenes Generation ───────────────────────────────────────

/**
 * Generate images for all scenes in a project that have prompts.
 */
export async function generateAllImages(
  input: GenerateAllImagesInput
): Promise<GenerateAllImagesResult> {
  const { projectId, countPerScene = 1 } = input;

  try {
    const project = await getProject(projectId);
    if (!project) {
      return {
        success: false,
        totalImages: 0,
        scenesProcessed: 0,
        provider: "",
        errors: [{ sceneId: "", error: "Project not found" }],
      };
    }

    const scenesWithPrompts = project.scenes.filter((s) => s.prompt);
    if (scenesWithPrompts.length === 0) {
      return {
        success: false,
        totalImages: 0,
        scenesProcessed: 0,
        provider: "",
        errors: [{ sceneId: "", error: "No scenes with prompts found" }],
      };
    }

    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H4", location: "src/lib/services/image-generation-service.ts:195", message: "Bulk image generation started", data: { projectId, provider: imageGenProvider.name, scenesWithPrompts: scenesWithPrompts.length, totalScenes: project.scenes.length, countPerScene }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    let totalImages = 0;
    let provider = "";
    const errors: { sceneId: string; error: string }[] = [];

    for (const scene of scenesWithPrompts) {
      const result = await generateSceneImages({
        projectId,
        sceneId: scene.id,
        count: countPerScene,
      });

      if (result.success) {
        totalImages += result.imageCount;
        provider = result.provider;
      } else {
        errors.push({ sceneId: scene.id, error: result.error ?? "Unknown error" });
      }
    }

    return {
      success: errors.length < scenesWithPrompts.length,
      totalImages,
      scenesProcessed: scenesWithPrompts.length,
      provider,
      errors,
    };
  } catch (err) {
    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H3", location: "src/lib/services/image-generation-service.ts:226", message: "Bulk image generation failed", data: { projectId, error: err instanceof Error ? err.message : "unknown error" }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion
    return {
      success: false,
      totalImages: 0,
      scenesProcessed: 0,
      provider: "",
      errors: [
        {
          sceneId: "",
          error: err instanceof Error ? err.message : "Unknown error",
        },
      ],
    };
  }
}
