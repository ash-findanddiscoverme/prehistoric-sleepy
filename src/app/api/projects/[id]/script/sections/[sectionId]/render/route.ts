import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;

    const scenes = await prisma.scene.findMany({
      where: { projectId, scriptSectionId: sectionId, sceneStatus: { not: "planned" } },
      include: { generatedImages: { where: { status: "complete" }, orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { order: "asc" },
    });

    if (scenes.length < 1) {
      return NextResponse.json({ error: "No scenes with images to render" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Section render queued",
      sceneCount: scenes.length,
    });
  } catch (error) {
    console.error("Failed to render section:", error);
    return NextResponse.json({ error: "Failed to render section" }, { status: 500 });
  }
}
