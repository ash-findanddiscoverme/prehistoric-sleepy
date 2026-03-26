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

    const image = await prisma.generatedImage.findFirst({
      where: { id: imageId, projectId, sceneId, status: "complete" },
    });

    if (!image) {
      return NextResponse.json({ error: "Image not found on this scene" }, { status: 404 });
    }

    await prisma.generatedImage.update({
      where: { id: imageId },
      data: { createdAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to set primary image:", error);
    return NextResponse.json({ error: "Failed to set primary image" }, { status: 500 });
  }
}
