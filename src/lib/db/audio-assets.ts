import { prisma } from "./prisma";
import { storage } from "@/lib/storage";
import { audioFilename, sanitizeFilename } from "@/lib/storage";
import type { AudioType } from "@/types";

interface CreateAudioAssetInput {
  projectId: string;
  projectSlug: string;
  type: AudioType;
  content: Buffer;
  originalFilename?: string;
  label?: string;
  mimeType?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

/** Save an audio file to storage and create a DB record */
export async function createAudioAsset(input: CreateAudioAssetInput) {
  const filename = input.originalFilename
    ? sanitizeFilename(input.originalFilename)
    : audioFilename(input.type, input.label);

  const relativePath = `audio/${filename}`;

  const result = await storage.writeFile(input.projectSlug, {
    relativePath,
    content: input.content,
    mimeType: input.mimeType ?? "audio/mpeg",
  });

  return prisma.audioAsset.create({
    data: {
      projectId: input.projectId,
      type: input.type,
      filename,
      storagePath: relativePath,
      mimeType: input.mimeType ?? "audio/mpeg",
      sizeBytes: result.sizeBytes,
      durationMs: input.durationMs ?? null,
      label: input.label ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
  });
}

/** List audio assets for a project, optionally filtered by type */
export async function listAudioAssets(projectId: string, type?: AudioType) {
  return prisma.audioAsset.findMany({
    where: { projectId, ...(type && { type }) },
    orderBy: { createdAt: "asc" },
  });
}

/** Delete an audio asset from storage and DB */
export async function deleteAudioAsset(assetId: string, projectSlug: string) {
  const asset = await prisma.audioAsset.findUniqueOrThrow({ where: { id: assetId } });
  await storage.deleteFile(projectSlug, asset.storagePath);
  return prisma.audioAsset.delete({ where: { id: assetId } });
}
