import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createAudioAsset, listAudioAssets, deleteAudioAsset } from "@/lib/db/audio-assets";
import { ACCEPTED_AUDIO_TYPES, MAX_AUDIO_SIZE_BYTES } from "@/lib/utils/validation";
import type { AudioType } from "@/types";

const MIME_TO_EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
};

function isAcceptedMime(mime: string): boolean {
  return (ACCEPTED_AUDIO_TYPES as readonly string[]).includes(mime);
}

// ─── GET: list audio for a project ──────────────────────────────

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const assets = await listAudioAssets(id);
    return NextResponse.json(assets);
  } catch (error) {
    console.error("Failed to list audio assets:", error);
    return NextResponse.json({ error: "Failed to list audio" }, { status: 500 });
  }
}

// ─── POST: upload audio file ────────────────────────────────────

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify project exists and get slug
    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Parse multipart form data
    const formData = await request.formData();
    const file = formData.get("file");
    const audioType = (formData.get("type") as string) || "narration";
    const label = (formData.get("label") as string) || undefined;

    // Validate file presence
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No audio file provided. Include a 'file' field in the form data." },
        { status: 400 }
      );
    }

    // Validate audio type
    const validTypes: string[] = ["narration", "music", "sfx"];
    if (!validTypes.includes(audioType)) {
      return NextResponse.json(
        { error: `Invalid audio type "${audioType}". Must be one of: narration, music, sfx` },
        { status: 400 }
      );
    }

    // Validate MIME type
    const mimeType = file.type || guessMimeFromName(file.name);
    if (!isAcceptedMime(mimeType)) {
      return NextResponse.json(
        {
          error: `Unsupported file type "${mimeType}". Accepted: mp3, wav, m4a`,
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_AUDIO_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `File too large (${formatBytes(file.size)}). Maximum: ${formatBytes(MAX_AUDIO_SIZE_BYTES)}`,
        },
        { status: 400 }
      );
    }

    // #region agent log
    await fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "L2", location: "src/app/api/projects/[id]/audio/route.ts:99", message: "Audio upload validated", data: { projectId: project.id, filename: file.name, mimeType, sizeBytes: file.size, audioType }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion

    // Read file content
    const arrayBuffer = await file.arrayBuffer();
    const content = Buffer.from(arrayBuffer);

    // Attempt basic duration detection from file header
    const durationMs = detectDuration(content, mimeType);

    // Persist to storage + database
    const asset = await createAudioAsset({
      projectId: project.id,
      projectSlug: project.slug,
      type: audioType as AudioType,
      content,
      originalFilename: file.name,
      label,
      mimeType,
      durationMs: durationMs ?? undefined,
      metadata: {
        originalSize: file.size,
        uploadedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json(asset, { status: 201 });
  } catch (error) {
    // #region agent log
    await fetch("http://127.0.0.1:7548/ingest/b109a3ea-b14c-40a9-abfe-e085c4684923", { method: "POST", headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "42ad17" }, body: JSON.stringify({ sessionId: "42ad17", runId: "initial", hypothesisId: "L4", location: "src/app/api/projects/[id]/audio/route.ts:125", message: "Audio upload failed", data: { error: error instanceof Error ? error.message : "unknown error" }, timestamp: Date.now() }) }).catch(() => {});
    // #endregion
    console.error("Failed to upload audio:", error);
    return NextResponse.json({ error: "Failed to upload audio file" }, { status: 500 });
  }
}

// ─── DELETE: remove an audio asset ──────────────────────────────

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const assetId = searchParams.get("assetId");

    if (!assetId) {
      return NextResponse.json(
        { error: "Missing assetId query parameter" },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id },
      select: { slug: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    await deleteAudioAsset(assetId, project.slug);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete audio:", error);
    return NextResponse.json({ error: "Failed to delete audio" }, { status: 500 });
  }
}

// ─── Helpers ────────────────────────────────────────────────────

function guessMimeFromName(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "mp3":
      return "audio/mpeg";
    case "wav":
      return "audio/wav";
    case "m4a":
      return "audio/mp4";
    default:
      return "application/octet-stream";
  }
}

/**
 * Best-effort duration detection from MP3 headers.
 * Returns duration in milliseconds or null if not detectable.
 *
 * For MP3: reads the first frame header to get bitrate and uses file size.
 * This is approximate but good enough for display purposes.
 */
function detectDuration(buffer: Buffer, mimeType: string): number | null {
  try {
    if (mimeType === "audio/mpeg" || mimeType === "audio/mp3") {
      return detectMp3Duration(buffer);
    }
    if (mimeType === "audio/wav" || mimeType === "audio/x-wav") {
      return detectWavDuration(buffer);
    }
  } catch {
    // Duration detection is best-effort
  }
  return null;
}

function detectMp3Duration(buffer: Buffer): number | null {
  // Find the first MP3 frame sync (0xFF 0xFB, 0xFF 0xFA, 0xFF 0xF3, 0xFF 0xF2)
  let offset = 0;

  // Skip ID3v2 tag if present
  if (buffer.length > 10 && buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) {
    const tagSize =
      ((buffer[6] & 0x7f) << 21) |
      ((buffer[7] & 0x7f) << 14) |
      ((buffer[8] & 0x7f) << 7) |
      (buffer[9] & 0x7f);
    offset = tagSize + 10;
  }

  // Find frame sync
  while (offset < buffer.length - 4) {
    if (buffer[offset] === 0xff && (buffer[offset + 1] & 0xe0) === 0xe0) {
      break;
    }
    offset++;
  }

  if (offset >= buffer.length - 4) return null;

  const header = buffer.readUInt32BE(offset);
  const versionBits = (header >> 19) & 0x03;
  const layerBits = (header >> 17) & 0x03;
  const bitrateBits = (header >> 12) & 0x0f;

  // MPEG1 Layer 3 bitrate table
  const bitrateTable: Record<number, number[]> = {
    // version 3 = MPEG1
    3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
  };

  if (versionBits !== 3 || layerBits !== 1) return null; // Only MPEG1 Layer 3
  const bitrate = bitrateTable[3]?.[bitrateBits];
  if (!bitrate) return null;

  const dataSize = buffer.length - offset;
  const durationSec = (dataSize * 8) / (bitrate * 1000);
  return Math.round(durationSec * 1000);
}

function detectWavDuration(buffer: Buffer): number | null {
  // WAV: "RIFF" header, look for "fmt " chunk to get sample rate and byte rate
  if (buffer.length < 44) return null;
  if (buffer.toString("ascii", 0, 4) !== "RIFF") return null;

  const byteRate = buffer.readUInt32LE(28);
  const dataSize = buffer.readUInt32LE(40);

  if (byteRate <= 0) return null;
  return Math.round((dataSize / byteRate) * 1000);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
