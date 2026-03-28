import { prisma } from "./prisma";
import { storage, renderFilename, exportFilename } from "@/lib/storage";

interface CreateRenderJobInput {
  projectId: string;
  format?: string;
  resolution?: string;
  fps?: number;
}

/** Queue a new render job */
export async function createRenderJob(input: CreateRenderJobInput) {
  return prisma.renderJob.create({
    data: {
      projectId: input.projectId,
      status: "queued",
      format: input.format ?? "mp4",
      resolution: input.resolution ?? "1920x1080",
      fps: input.fps ?? 30,
    },
  });
}

/** Mark a render job as started */
export async function startRenderJob(jobId: string) {
  return prisma.renderJob.update({
    where: { id: jobId },
    data: { status: "rendering", startedAt: new Date() },
  });
}

/** Update render progress (0-1) */
export async function updateRenderProgress(jobId: string, progress: number) {
  return prisma.renderJob.update({
    where: { id: jobId },
    data: { progress: Math.min(1, Math.max(0, progress)) },
  });
}

/** Mark a render job as complete with its output file */
export async function completeRenderJob(
  jobId: string,
  projectSlug: string,
  projectTitle: string,
  outputContent: Buffer,
  format = "mp4"
) {
  const outputRelPath = `renders/${renderFilename(format)}`;
  const exportRelPath = `exports/${exportFilename(projectTitle, format)}`;

  // Store render output
  await storage.writeFile(projectSlug, {
    relativePath: outputRelPath,
    content: outputContent,
    mimeType: `video/${format}`,
  });

  // Copy to exports folder
  await storage.writeFile(projectSlug, {
    relativePath: exportRelPath,
    content: outputContent,
    mimeType: `video/${format}`,
  });

  return prisma.renderJob.update({
    where: { id: jobId },
    data: {
      status: "complete",
      progress: 1,
      outputPath: outputRelPath,
      exportPath: exportRelPath,
      completedAt: new Date(),
    },
  });
}

/** Mark a render job as failed */
export async function failRenderJob(jobId: string, error: string) {
  return prisma.renderJob.update({
    where: { id: jobId },
    data: { status: "failed", error, completedAt: new Date() },
  });
}

/** List render jobs for a project */
export async function listRenderJobs(projectId: string) {
  return prisma.renderJob.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });
}

/** Get render job by ID */
export async function getRenderJob(jobId: string) {
  return prisma.renderJob.findUniqueOrThrow({ where: { id: jobId } });
}

export async function updateRenderPhase(jobId: string, progress: number, phase: string) {
  return prisma.renderJob.update({
    where: { id: jobId },
    data: { 
      progress: Math.min(1, Math.max(0, progress)),
      metadata: JSON.stringify({ phase, updatedAt: Date.now() }),
    },
  });
}

export async function deleteRenderJob(jobId: string) {
  return prisma.renderJob.delete({ where: { id: jobId } });
}
