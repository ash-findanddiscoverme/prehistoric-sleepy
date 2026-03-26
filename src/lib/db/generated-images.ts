import { prisma } from "./prisma";
import { storage } from "@/lib/storage";
import { sceneImageFilename } from "@/lib/storage";

interface CreateGeneratedImageInput {
  projectId: string;
  projectSlug: string;
  sceneId?: string;
  sceneOrder?: number;
  prompt: string;
  negativePrompt?: string;
  provider?: string;
  content?: Buffer;      // if the image is already available
  url?: string;          // if it's a remote URL to be downloaded later
  mimeType?: string;
  width?: number;
  height?: number;
  metadata?: Record<string, unknown>;
}

/** Create a generated image record, optionally storing the file */
export async function createGeneratedImage(input: CreateGeneratedImageInput) {
  let storagePath: string | null = null;
  let sizeBytes: number | null = null;
  let status = "pending";

  if (input.content) {
    // Count existing images for this scene to determine version
    const existing = input.sceneId
      ? await prisma.generatedImage.count({
          where: { sceneId: input.sceneId },
        })
      : 0;

    const filename = sceneImageFilename(
      input.sceneOrder ?? 0,
      existing + 1,
      input.mimeType === "image/jpeg" ? "jpg" : "png"
    );
    const relPath = `images/${filename}`;

    const result = await storage.writeFile(input.projectSlug, {
      relativePath: relPath,
      content: input.content,
      mimeType: input.mimeType ?? "image/png",
    });

    storagePath = relPath;
    sizeBytes = result.sizeBytes;
    status = "complete";
  }

  return prisma.generatedImage.create({
    data: {
      projectId: input.projectId,
      sceneId: input.sceneId ?? null,
      prompt: input.prompt,
      negativePrompt: input.negativePrompt ?? null,
      provider: input.provider ?? null,
      storagePath,
      url: input.url ?? null,
      mimeType: input.mimeType ?? "image/png",
      width: input.width ?? null,
      height: input.height ?? null,
      sizeBytes,
      status,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
  });
}

/** Mark an image as complete with its stored file */
export async function completeGeneratedImage(
  imageId: string,
  projectSlug: string,
  content: Buffer,
  sceneOrder: number,
  mimeType = "image/png"
) {
  const existing = await prisma.generatedImage.findUniqueOrThrow({
    where: { id: imageId },
  });

  const version = existing.sceneId
    ? await prisma.generatedImage.count({
        where: { sceneId: existing.sceneId, status: "complete" },
      })
    : 0;

  const filename = sceneImageFilename(
    sceneOrder,
    version + 1,
    mimeType === "image/jpeg" ? "jpg" : "png"
  );
  const relPath = `images/${filename}`;

  const result = await storage.writeFile(projectSlug, {
    relativePath: relPath,
    content,
    mimeType,
  });

  return prisma.generatedImage.update({
    where: { id: imageId },
    data: {
      storagePath: relPath,
      sizeBytes: result.sizeBytes,
      mimeType,
      status: "complete",
    },
  });
}

/** Mark an image as failed */
export async function failGeneratedImage(imageId: string, error: string) {
  return prisma.generatedImage.update({
    where: { id: imageId },
    data: { status: "failed", error },
  });
}

/** List images for a project, optionally filtered by scene */
export async function listGeneratedImages(projectId: string, sceneId?: string) {
  return prisma.generatedImage.findMany({
    where: { projectId, ...(sceneId && { sceneId }) },
    orderBy: { createdAt: "asc" },
  });
}

/** Delete an image from storage and DB */
export async function deleteGeneratedImage(imageId: string, projectSlug: string) {
  const img = await prisma.generatedImage.findUniqueOrThrow({ where: { id: imageId } });
  if (img.storagePath) {
    await storage.deleteFile(projectSlug, img.storagePath);
  }
  return prisma.generatedImage.delete({ where: { id: imageId } });
}
