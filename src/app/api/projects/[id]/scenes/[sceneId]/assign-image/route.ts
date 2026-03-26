import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sceneId: string }> }
) {
  try {
    const { id: projectId, sceneId } = await params;
    const body = await request.json();
    const { imageId } = body;

    if (!imageId) {
      return NextResponse.json({ error: "imageId is required" }, { status: 400 });
    }

    const scene = await prisma.scene.findFirst({
      where: { id: sceneId, projectId },
    });

    if (!scene) {
      return NextResponse.json({ error: "Scene not found" }, { status: 404 });
    }

    const image = await prisma.generatedImage.findFirst({
      where: { id: imageId, projectId, status: "complete" },
    });

    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    await prisma.generatedImage.update({
      where: { id: imageId },
      data: { sceneId, createdAt: new Date() },
    });

    await prisma.scene.update({
      where: { id: sceneId },
      data: { sceneStatus: "complete" },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to assign image:", error);
    return NextResponse.json({ error: "Failed to assign image" }, { status: 500 });
  }
}
