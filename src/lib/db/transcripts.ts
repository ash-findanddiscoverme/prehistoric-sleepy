import { prisma } from "./prisma";
import { storage } from "@/lib/storage";
import { transcriptFilename } from "@/lib/storage";

interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

interface UpsertTranscriptInput {
  projectId: string;
  projectSlug: string;
  fullText: string;
  provider?: string;
  wordTimings?: WordTiming[];
}

/**
 * Create or replace the transcript for a project.
 * Each upsert increments the version and writes a JSON snapshot to storage.
 */
export async function upsertTranscript(input: UpsertTranscriptInput) {
  const existing = await prisma.transcript.findUnique({
    where: { projectId: input.projectId },
  });

  const nextVersion = (existing?.version ?? 0) + 1;
  const filename = transcriptFilename(nextVersion);
  const relativePath = `transcripts/${filename}`;

  // Write JSON snapshot to storage
  const snapshot = {
    version: nextVersion,
    provider: input.provider ?? null,
    fullText: input.fullText,
    wordTimings: input.wordTimings ?? [],
    createdAt: new Date().toISOString(),
  };

  await storage.writeFile(input.projectSlug, {
    relativePath,
    content: JSON.stringify(snapshot, null, 2),
    mimeType: "application/json",
  });

  const data = {
    fullText: input.fullText,
    provider: input.provider ?? null,
    wordTimings: input.wordTimings ? JSON.stringify(input.wordTimings) : null,
    version: nextVersion,
    storagePath: relativePath,
  };

  if (existing) {
    return prisma.transcript.update({
      where: { id: existing.id },
      data,
    });
  }

  return prisma.transcript.create({
    data: {
      projectId: input.projectId,
      ...data,
    },
  });
}

/** Get transcript for a project */
export async function getTranscript(projectId: string) {
  return prisma.transcript.findUnique({ where: { projectId } });
}

/** Read word timings from the stored JSON snapshot */
export async function readTranscriptTimings(
  projectSlug: string,
  storagePath: string
): Promise<WordTiming[]> {
  const result = await storage.readFile(projectSlug, storagePath);
  const parsed = JSON.parse(result.content.toString("utf-8"));
  return parsed.wordTimings ?? [];
}
