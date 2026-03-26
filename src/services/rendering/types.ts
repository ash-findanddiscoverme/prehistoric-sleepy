/**
 * Provider adapter interface for video rendering.
 *
 * The primary implementation will use Remotion, but this interface
 * allows swapping in cloud rendering services later.
 */

export interface RenderRequest {
  projectId: string;
  format?: "mp4" | "webm";
  quality?: "draft" | "production";
  fps?: number;
  width?: number;
  height?: number;
}

export interface RenderProgress {
  jobId: string;
  progress: number; // 0.0 - 1.0
  status: "queued" | "rendering" | "complete" | "failed";
  outputPath?: string;
  error?: string;
}

export interface RenderingProvider {
  readonly name: string;

  /** Start a render job, returns the job ID */
  startRender(request: RenderRequest): Promise<string>;

  /** Poll the progress of a render job */
  getProgress(jobId: string): Promise<RenderProgress>;

  /** Cancel a running render job */
  cancelRender(jobId: string): Promise<void>;
}
