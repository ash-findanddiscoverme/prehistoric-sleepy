import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getProject } from "@/lib/db/projects";
import { transcribeAudio } from "@/lib/services/transcription-service";

function calculateSimilarity(textA: string, textB: string): number {
  const wordsA = new Set(textA.toLowerCase().split(/\s+/).filter(Boolean));
  const wordsB = new Set(textB.toLowerCase().split(/\s+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let shared = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) shared++;
  }
  return shared / Math.max(wordsA.size, wordsB.size);
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;

    const project = await getProject(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const section = project.scriptSections.find((s) => s.id === sectionId);
    if (!section) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }

    if (!section.audioAssetId) {
      return NextResponse.json({ error: "No narration audio to verify" }, { status: 400 });
    }

    if (!section.content) {
      return NextResponse.json({ error: "No script content to compare against" }, { status: 400 });
    }

    const result = await transcribeAudio({ projectId, audioAssetId: section.audioAssetId });
    if (!result.success) {
      return NextResponse.json({ error: "Transcription failed: " + result.error }, { status: 400 });
    }

    const transcript = await prisma.transcript.findFirst({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });

    if (!transcript) {
      return NextResponse.json({ error: "Transcription produced no result" }, { status: 400 });
    }

    const similarity = calculateSimilarity(transcript.fullText, section.content);
    const verified = similarity > 0.8;

    await prisma.scriptSection.update({
      where: { id: sectionId },
      data: { narrationVerified: verified },
    });

    return NextResponse.json({
      success: true,
      similarity: Math.round(similarity * 100),
      verified,
      transcriptPreview: transcript.fullText.substring(0, 200),
    });
  } catch (error) {
    console.error("Failed to verify narration:", error);
    return NextResponse.json({ error: "Failed to verify narration" }, { status: 500 });
  }
}
