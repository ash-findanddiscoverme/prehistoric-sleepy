import { NextResponse } from "next/server";
import { getRenderJob, deleteRenderJob } from "@/lib/db/render-jobs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; jobId: string }> }
) {
  try {
    const { id, jobId } = await params;
    const job = await getRenderJob(jobId);

    if (job.projectId !== id) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    await deleteRenderJob(jobId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete render job:", error);
    return NextResponse.json(
      { error: "Failed to delete render job" },
      { status: 500 }
    );
  }
}
