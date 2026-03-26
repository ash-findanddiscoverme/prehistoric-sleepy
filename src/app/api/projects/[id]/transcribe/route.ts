import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/services/transcription-service";
import { getTranscript } from "@/lib/db/transcripts";
import { prisma } from "@/lib/db/prisma";

/**
 * POST /api/projects/:id/transcribe
 *
 * Triggers transcription for a project's audio asset.
 * Body: { audioAssetId: string, language?: string }
 *
 * If no audioAssetId is provided, uses the first narration-type audio asset.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Parse optional body
    let audioAssetId: string | undefined;
    let language: string | undefined;

    try {
      const body = await request.json();
      audioAssetId = body.audioAssetId;
      language = body.language;
    } catch {
      // Empty body is fine — we'll auto-detect
    }

    // If no specific audio asset, find the first narration asset
    if (!audioAssetId) {
      const narrationAsset = await prisma.audioAsset.findFirst({
        where: { projectId: id, type: "narration" },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });

      if (!narrationAsset) {
        return NextResponse.json(
          { error: "No narration audio found. Upload a narration audio file first." },
          { status: 400 }
        );
      }

      audioAssetId = narrationAsset.id;
    }

    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H1", location: "src/app/api/projects/[id]/transcribe/route.ts:61", message: "Transcription requested", data: { projectId: id, audioAssetId, provider: process.env.TRANSCRIPTION_PROVIDER ?? "mock", language: language ?? null }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    // Run transcription
    const result = await transcribeAudio({
      projectId: id,
      audioAssetId,
      language,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error ?? "Transcription failed" },
        { status: 500 }
      );
    }

    // Fetch the updated transcript to return to the client
    const transcript = await getTranscript(id);

    return NextResponse.json({
      success: true,
      provider: result.provider,
      transcript: transcript
        ? {
            id: transcript.id,
            fullText: transcript.fullText,
            provider: transcript.provider,
            version: transcript.version,
            wordTimings: transcript.wordTimings
              ? JSON.parse(transcript.wordTimings)
              : null,
            createdAt: transcript.createdAt.toISOString(),
            updatedAt: transcript.updatedAt.toISOString(),
          }
        : null,
    });
  } catch (error) {
    // #region agent log
    fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "H3", location: "src/app/api/projects/[id]/transcribe/route.ts:97", message: "Transcription route failed", data: { error: error instanceof Error ? error.message : "unknown error" }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion
    console.error("Transcription API error:", error);
    return NextResponse.json(
      { error: "Internal server error during transcription" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/projects/:id/transcribe
 *
 * Returns the current transcript for a project, if any.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const transcript = await getTranscript(id);

    if (!transcript) {
      return NextResponse.json({ transcript: null });
    }

    return NextResponse.json({
      transcript: {
        id: transcript.id,
        fullText: transcript.fullText,
        provider: transcript.provider,
        version: transcript.version,
        storagePath: transcript.storagePath,
        wordTimings: transcript.wordTimings
          ? JSON.parse(transcript.wordTimings)
          : null,
        createdAt: transcript.createdAt.toISOString(),
        updatedAt: transcript.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Get transcript error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transcript" },
      { status: 500 }
    );
  }
}
