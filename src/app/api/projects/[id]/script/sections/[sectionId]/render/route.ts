import { NextResponse } from "next/server";
import { renderSection } from "@/lib/services/render-service";
import { getRenderQueueStatus } from "@/lib/services/render-queue";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; sectionId: string }> }
) {
  try {
    const { id: projectId, sectionId } = await params;

    let quality: "draft" | "production" = "draft";
    try {
      const body = await request.json();
      if (body.quality === "production") quality = "production";
    } catch {}

    const result = await renderSection({ projectId, sectionId, quality });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const queueStatus = getRenderQueueStatus();

    return NextResponse.json({
      success: true,
      jobId: result.jobId,
      queuePosition: queueStatus.pending,
    });
  } catch (error) {
    console.error("Failed to start section render:", error);
    return NextResponse.json({ error: "Failed to start render" }, { status: 500 });
  }
}
