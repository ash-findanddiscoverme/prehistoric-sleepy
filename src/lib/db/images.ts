import { prisma } from "./prisma";

// ─── Types ───────────────────────────────────────────────────────

export interface CreateImageInput {
  projectId: string;
  sceneId: string;
  prompt: string;
  negativePrompt?: string;
  provider?: string;
  storagePath?: string;
  url?: string;
  mimeType?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  status?: string;
  error?: string;
  metadata?: string;
}

export interface UpdateImageInput {
  status?: string;
  storagePath?: string;
  url?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  error?: string;
  metadata?: string;
}

// ─── Queries ─────────────────────────────────────────────────────

/** Get all images for a scene */
export async function listImagesByScene(sceneId: string) {
  return prisma.generatedImage.findMany({
    where: { sceneId },
    orderBy: { createdAt: "desc" },
  });
}

/** Get all images for a project */
export async function listImagesByProject(projectId: string) {
  return prisma.generatedImage.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });
}

/** Get a single image by ID */
export async function getImage(imageId: string) {
  return prisma.generatedImage.findUnique({ where: { id: imageId } });
}

// ─── Mutations ───────────────────────────────────────────────────

/** Create a new GeneratedImage record */
export async function createImage(input: CreateImageInput) {
  return prisma.generatedImage.create({
    data: {
      projectId: input.projectId,
      sceneId: input.sceneId,
      prompt: input.prompt,
      negativePrompt: input.negativePrompt ?? null,
      provider: input.provider ?? null,
      storagePath: input.storagePath ?? null,
      url: input.url ?? null,
      mimeType: input.mimeType ?? "image/png",
      width: input.width ?? null,
      height: input.height ?? null,
      sizeBytes: input.sizeBytes ?? null,
      status: input.status ?? "pending",
      error: input.error ?? null,
      metadata: input.metadata ?? null,
    },
  });
}

/** Update an existing image record */
export async function updateImage(imageId: string, input: UpdateImageInput) {
  return prisma.generatedImage.update({
    where: { id: imageId },
    data: {
      ...(input.status !== undefined && { status: input.status }),
      ...(input.storagePath !== undefined && { storagePath: input.storagePath }),
      ...(input.url !== undefined && { url: input.url }),
      ...(input.width !== undefined && { width: input.width }),
      ...(input.height !== undefined && { height: input.height }),
      ...(input.sizeBytes !== undefined && { sizeBytes: input.sizeBytes }),
      ...(input.error !== undefined && { error: input.error }),
      ...(input.metadata !== undefined && { metadata: input.metadata }),
    },
  });
}

/** Delete all images for a scene */
export async function deleteImagesByScene(sceneId: string) {
  return prisma.generatedImage.deleteMany({ where: { sceneId } });
}

/** Delete a single image */
export async function deleteImage(imageId: string) {
  return prisma.generatedImage.delete({ where: { id: imageId } });
}
