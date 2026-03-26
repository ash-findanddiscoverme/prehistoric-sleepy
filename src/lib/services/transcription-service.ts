/**
 * Transcription service.
 *
 * Orchestrates the full transcription flow:
 *   1. Read the audio asset from storage
 *   2. Send it to the transcription provider
 *   3. Store raw, cleaned, and JSON transcript data
 *   4. Update the project transcript record via DB layer
 *
 * This is the single entry point for triggering transcription
 * from an API route or background job.
 */

import { prisma } from "@/lib/db/prisma";
import { storage } from "@/lib/storage";
import { transcriptionProvider } from "@/lib/providers/transcription";
import { upsertTranscript } from "@/lib/db/transcripts";
import type { TranscriptionResult } from "@/lib/providers/transcription";

// ─── Transcription statuses ─────────────────────────────────────

export const TRANSCRIPTION_STATUSES = [
  "idle",
  "transcribing",
  "completed",
  "failed",
] as const;

export type TranscriptionStatus = (typeof TRANSCRIPTION_STATUSES)[number];

// ─── Service input / output ─────────────────────────────────────

export interface TranscribeAudioInput {
  projectId: string;
  /** ID of the audio asset to transcribe */
  audioAssetId: string;
  /** Optional language hint */
  language?: string;
}

export interface TranscribeAudioResult {
  success: boolean;
  transcriptId: string | null;
  provider: string;
  error?: string;
}

// ─── Main service function ──────────────────────────────────────

export async function transcribeAudio(
  input: TranscribeAudioInput
): Promise<TranscribeAudioResult> {
  // 1. Fetch project and audio asset
  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    select: { id: true, slug: true, status: true },
  });

  if (!project) {
    return { success: false, transcriptId: null, provider: "", error: "Project not found" };
  }

  const audioAsset = await prisma.audioAsset.findUnique({
    where: { id: input.audioAssetId },
    select: { id: true, projectId: true, storagePath: true, mimeType: true, filename: true },
  });

  if (!audioAsset || audioAsset.projectId !== project.id) {
    return { success: false, transcriptId: null, provider: "", error: "Audio asset not found" };
  }

  try {
    // 2. Read the audio file from storage
    const fileResult = await storage.readFile(project.slug, audioAsset.storagePath);

    // 3. Send to transcription provider
    const result: TranscriptionResult = await transcriptionProvider.transcribe({
      audioBuffer: fileResult.content,
      mimeType: audioAsset.mimeType,
      filename: audioAsset.filename,
      language: input.language,
    });

    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H1", location: "src/lib/services/transcription-service.ts:84", message: "Transcription provider returned result", data: { projectId: project.id, provider: result.provider, audioBytes: fileResult.content.length, cleanedTextLength: result.cleanedText.length, segmentCount: result.segments.length, durationMs: result.durationMs }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    // 4. Store transcript via existing DB layer
    //    This writes the JSON snapshot to storage and upserts the DB record
    const transcript = await upsertTranscript({
      projectId: project.id,
      projectSlug: project.slug,
      fullText: result.cleanedText,
      provider: result.provider,
      wordTimings: result.segments.map((s) => ({
        word: s.text,
        startMs: s.startMs,
        endMs: s.endMs,
      })),
    });

    // 5. Also write the full raw + cleaned + JSON data to storage
    //    as a separate detailed transcript file for downstream use
    const detailedPath = `transcripts/detailed-v${transcript.version}.json`;
    await storage.writeFile(project.slug, {
      relativePath: detailedPath,
      content: JSON.stringify(
        {
          version: transcript.version,
          provider: result.provider,
          rawText: result.rawText,
          cleanedText: result.cleanedText,
          jsonData: result.jsonData,
          segments: result.segments,
          durationMs: result.durationMs,
          audioAssetId: audioAsset.id,
          transcribedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      mimeType: "application/json",
    });

    return {
      success: true,
      transcriptId: transcript.id,
      provider: result.provider,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Transcription failed";
    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H3", location: "src/lib/services/transcription-service.ts:131", message: "Transcription service failed", data: { projectId: input.projectId, audioAssetId: input.audioAssetId, error: message }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion
    console.error("Transcription error:", message);

    return {
      success: false,
      transcriptId: null,
      provider: transcriptionProvider.name,
      error: message,
    };
  }
}
