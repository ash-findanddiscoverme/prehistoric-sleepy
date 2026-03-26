import { NextResponse } from "next/server";
import { getImage, deleteImage } from "@/lib/db/images";
import { getProject } from "@/lib/db/projects";
import { storage } from "@/lib/storage";

/** GET /api/projects/:id/images/:imageId — serve an image from local storage */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const { id, imageId } = await params;

    const image = await getImage(imageId);
    if (!image || image.projectId !== id) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    if (!image.storagePath) {
      return NextResponse.json(
        { error: "Image has no storage path" },
        { status: 404 }
      );
    }

    const project = await getProject(id);
    if (!project) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }

    const file = await storage.readFile(project.slug, image.storagePath);

    return new NextResponse(new Uint8Array(file.content), {
      headers: {
        "Content-Type": image.mimeType,
        "Content-Length": String(file.sizeBytes),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Failed to serve image:", error);
    return NextResponse.json(
      { error: "Failed to serve image" },
      { status: 500 }
    );
  }
}

/** DELETE /api/projects/:id/images/:imageId — delete a single image */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const { id, imageId } = await params;

    const image = await getImage(imageId);
    if (!image || image.projectId !== id) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Delete from storage if path exists
    if (image.storagePath) {
      const project = await getProject(id);
      if (project) {
        try {
          await storage.deleteFile(project.slug, image.storagePath);
        } catch {
          // File may already be gone
        }
      }
    }

    await deleteImage(imageId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete image:", error);
    return NextResponse.json(
      { error: "Failed to delete image" },
      { status: 500 }
    );
  }
}
