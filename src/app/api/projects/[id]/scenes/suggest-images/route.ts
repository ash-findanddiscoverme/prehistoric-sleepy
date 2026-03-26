import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { keywordSimilarity } from "@/lib/utils/text-similarity";

const MAX_CANDIDATES = 8;
const MIN_SCORE = 0.01;

interface ImageCandidate {
  imageId: string;
  storagePath: string;
  score: number;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;

    const scenes = await prisma.scene.findMany({
      where: { projectId },
      include: { generatedImages: { where: { status: "complete" } } },
      orderBy: { order: "asc" },
    });

    const allProjectImages = await prisma.generatedImage.findMany({
      where: {
        projectId,
        status: "complete",
        storagePath: { not: null },
      },
    });

    const suggestions: Record<string, ImageCandidate[]> = {};

    for (const scene of scenes) {
      const currentImageIds = new Set(scene.generatedImages.map((gi) => gi.id));
      const candidates: ImageCandidate[] = [];

      for (const img of allProjectImages) {
        if (currentImageIds.has(img.id)) continue;

        const score = keywordSimilarity(scene.narration, img.prompt);
        if (score >= MIN_SCORE) {
          candidates.push({
            imageId: img.id,
            storagePath: img.storagePath ?? "",
            score: Math.round(score * 100),
          });
        }
      }

      candidates.sort((a, b) => b.score - a.score);
      const topCandidates = candidates.slice(0, MAX_CANDIDATES);

      if (topCandidates.length > 0) {
        suggestions[scene.id] = topCandidates;
      }
    }

    return NextResponse.json({
      suggestions,
      available: allProjectImages.length,
    });
  } catch (error) {
    console.error("Failed to suggest images:", error);
    return NextResponse.json(
      { error: "Failed to suggest images" },
      { status: 500 }
    );
  }
}
