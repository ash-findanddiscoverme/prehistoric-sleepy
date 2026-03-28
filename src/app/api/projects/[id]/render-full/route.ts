import { NextResponse } from "next/server";
import { triggerRender } from "@/lib/services/render-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;

    let quality: "draft" | "production" = "draft";
    try {
      const body = await request.json();
      if (body.quality === "production") quality = "production";
    } catch {}

    const result = await triggerRender({ projectId, quality });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, jobId: result.jobId });
  } catch (error) {
    console.error("Failed to render full video:", error);
    return NextResponse.json({ error: "Failed to render full video" }, { status: 500 });
  }
}
