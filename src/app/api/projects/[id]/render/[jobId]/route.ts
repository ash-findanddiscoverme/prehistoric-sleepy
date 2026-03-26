import { NextResponse } from "next/server";
import { getRenderJob } from "@/lib/db/render-jobs";
import { getProject } from "@/lib/db/projects";
import { storage } from "@/lib/storage";

/** GET /api/projects/:id/render/:jobId — get render job status/progress */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; jobId: string }> }
) {
  try {
    const { id, jobId } = await params;
    const job = await getRenderJob(jobId);

    if (job.projectId !== id) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: job.id,
      status: job.status,
      progress: job.progress,
      format: job.format,
      resolution: job.resolution,
      fps: job.fps,
      outputPath: job.outputPath,
      exportPath: job.exportPath,
      error: job.error,
      metadata: job.metadata,
      startedAt: job.startedAt?.toISOString() ?? null,
      completedAt: job.completedAt?.toISOString() ?? null,
      createdAt: job.createdAt.toISOString(),
    });
  } catch (error) {
    console.error("Failed to get render job:", error);
    return NextResponse.json(
      { error: "Failed to get render job" },
      { status: 500 }
    );
  }
}
