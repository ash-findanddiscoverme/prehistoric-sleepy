import { NextResponse } from "next/server";
import { triggerRender, type RenderQuality } from "@/lib/services/render-service";
import { listRenderJobs } from "@/lib/db/render-jobs";

/** POST /api/projects/:id/render — trigger a new render */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    let quality: RenderQuality = "draft";
    try {
      const body = await request.json();
      if (body.quality === "draft" || body.quality === "production") {
        quality = body.quality;
      }
    } catch {
      // No body — use defaults
    }

    const result = await triggerRender({ projectId: id, quality });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      jobId: result.jobId,
    });
  } catch (error) {
    console.error("Failed to trigger render:", error);
    return NextResponse.json(
      { error: "Failed to trigger render" },
      { status: 500 }
    );
  }
}

/** GET /api/projects/:id/render — list all render jobs */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobs = await listRenderJobs(id);
    return NextResponse.json(jobs);
  } catch (error) {
    console.error("Failed to list render jobs:", error);
    return NextResponse.json(
      { error: "Failed to list render jobs" },
      { status: 500 }
    );
  }
}
