import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getProject } from "@/lib/db/projects";
import { storage } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; assetId: string }> }
) {
  try {
    const { id: projectId, assetId } = await params;

    const asset = await prisma.audioAsset.findFirst({
      where: { id: assetId, projectId },
    });

    if (!asset) {
      return NextResponse.json({ error: "Audio asset not found" }, { status: 404 });
    }

    const project = await getProject(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const file = await storage.readFile(project.slug, asset.storagePath);

    return new NextResponse(new Uint8Array(file.content), {
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(file.sizeBytes),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Failed to stream audio:", error);
    return NextResponse.json({ error: "Failed to stream audio" }, { status: 500 });
  }
}
