import { NextResponse } from "next/server";
import { buildSectionScenes } from "@/lib/services/section-pipeline-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;
    const result = await buildSectionScenes(projectId, sectionId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, sceneCount: result.sceneCount });
  } catch (error) {
    console.error("Failed to build section scenes:", error);
    return NextResponse.json({ error: "Failed to build section scenes" }, { status: 500 });
  }
}
