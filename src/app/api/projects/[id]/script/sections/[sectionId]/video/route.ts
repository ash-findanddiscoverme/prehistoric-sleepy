import { NextResponse } from "next/server";
import { getProject } from "@/lib/db/projects";
import { storage } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;
    const project = await getProject(projectId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const section = project.scriptSections.find((s) => s.id === sectionId);
    if (!section || !section.videoPath) return NextResponse.json({ error: "No video available" }, { status: 404 });

    const file = await storage.readFile(project.slug, section.videoPath);
    const safeName = "section-" + String(section.order + 1).padStart(2, "0") + ".mp4";

    return new NextResponse(new Uint8Array(file.content), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(file.sizeBytes),
        "Content-Disposition": 'attachment; filename="' + safeName + '"',
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Failed to serve video:", error);
    return NextResponse.json({ error: "Failed to serve video" }, { status: 500 });
  }
}
