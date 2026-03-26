import type { RenderingProvider, RenderRequest, RenderProgress } from "./types";

export class MockRenderingProvider implements RenderingProvider {
  readonly name = "mock";
  private jobs = new Map<string, RenderProgress>();

  async startRender(request: RenderRequest): Promise<string> {
    const jobId = `mock-render-${Date.now()}`;
    this.jobs.set(jobId, {
      jobId,
      progress: 0,
      status: "queued",
    });
    void request;
    return jobId;
  }

  async getProgress(jobId: string): Promise<RenderProgress> {
    const job = this.jobs.get(jobId);
    if (!job) {
      return { jobId, progress: 0, status: "failed", error: "Job not found" };
    }

    // Simulate progress
    if (job.status === "queued") {
      job.status = "rendering";
      job.progress = 0.1;
    } else if (job.status === "rendering" && job.progress < 1) {
      job.progress = Math.min(1, job.progress + 0.3);
      if (job.progress >= 1) {
        job.status = "complete";
        job.outputPath = `/tmp/mock-render-${jobId}.mp4`;
      }
    }

    return { ...job };
  }

  async cancelRender(jobId: string): Promise<void> {
    this.jobs.delete(jobId);
  }
}
