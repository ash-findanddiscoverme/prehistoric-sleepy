import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { id: projectId, sceneId } = await params;
    const body = await request.json();
    const direction: "up" | "down" = body.direction;
    const imageId: string | undefined = body.imageId;

    if (direction !== "up" && direction !== "down") {
      return NextResponse.json(
        { error: "direction must be up or down" },
        { status: 400 }
      );
    }

    const currentScene = await prisma.scene.findFirst({
      where: { id: sceneId, projectId },
      include: { generatedImages: { where: { status: "complete" }, orderBy: { createdAt: "desc" } } },
    });

    if (!currentScene) {
      return NextResponse.json({ error: "Scene not found" }, { status: 404 });
    }

    let targetImage = null;
    if (imageId) {
      targetImage = currentScene.generatedImages.find((img) => img.id === imageId) ?? null;
    }
    if (!targetImage) {
      targetImage = currentScene.generatedImages[0] ?? null;
    }

    if (!targetImage) {
      return NextResponse.json({ error: "No image to move" }, { status: 400 });
    }

    const adjacentOrder = direction === "up"
      ? currentScene.order - 1
      : currentScene.order + 1;

    const adjacentScene = await prisma.scene.findFirst({
      where: { projectId, order: adjacentOrder },
    });

    if (!adjacentScene) {
      return NextResponse.json(
        { error: "No adjacent scene in that direction" },
        { status: 400 }
      );
    }

    await prisma.generatedImage.update({
      where: { id: targetImage.id },
      data: { sceneId: adjacentScene.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to move image:", error);
    return NextResponse.json(
      { error: "Failed to move image" },
      { status: 500 }
    );
  }
}
