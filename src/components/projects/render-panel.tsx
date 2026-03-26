"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { SceneDTO, RenderJobDTO } from "@/types";

// ─── Props ───────────────────────────────────────────────────────

interface RenderPanelProps {
  projectId: string;
  scenes: SceneDTO[];
  renderJobs: RenderJobDTO[];
  audioDurationMs?: number;
}

// ─── Main Panel ──────────────────────────────────────────────────

export function RenderPanel({
  projectId,
  scenes,
  renderJobs,
  audioDurationMs,
}: RenderPanelProps) {
  const router = useRouter();
  const [renderingDraft, setRenderingDraft] = useState(false);
  const [renderingProd, setRenderingProd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const hasScenes = scenes.length > 0;
  const scenesReady = scenes.some(
    (s) => s.sceneStatus === "complete" || s.sceneStatus === "prompt_ready"
  );
  const activeJob = renderJobs.find(
    (j) => j.status === "queued" || j.status === "rendering"
  );
  const lastSceneEndMs = hasScenes ? Math.max(...scenes.map((s) => s.endMs ?? 0)) : 0;
  const coveragePct = audioDurationMs && audioDurationMs > 0
    ? Math.round((lastSceneEndMs / audioDurationMs) * 100)
    : null;
  const lowCoverage = coveragePct !== null && coveragePct < 80;

  // Poll active job for progress
  useEffect(() => {
    const jobId = activeJobId || activeJob?.id;
    if (!jobId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/projects/${projectId}/render/${jobId}`
        );
        if (!res.ok) return;
        const data = await res.json();

        if (data.status === "complete" || data.status === "failed") {
          clearInterval(interval);
          setActiveJobId(null);
          router.refresh();
        } else {
          // Trigger a refresh to update progress
          router.refresh();
        }
      } catch {
        // Ignore polling errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [activeJobId, activeJob?.id, projectId, router]);

  async function handleRender(quality: "draft" | "production") {
    const setRendering = quality === "draft" ? setRenderingDraft : setRenderingProd;
    setRendering(true);
    setError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to start render");
        return;
      }

      setActiveJobId(data.jobId);
      router.refresh();
    } catch {
      setError("Failed to start render");
    } finally {
      setRendering(false);
    }
  }

  return (
    <section>
      <h2 className="section-heading mb-3">
        Rendering
        {renderJobs.length > 0 && (
          <span className="ml-2 text-slate-400 font-normal">
            ({renderJobs.length} job{renderJobs.length !== 1 ? "s" : ""})
          </span>
        )}
      </h2>

      {/* Error banner */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-900/30 border border-red-500/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Render action buttons */}
      {lowCoverage && (
        <div className="mb-4 rounded-lg bg-amber-900 border border-amber-700 p-4 text-sm text-amber-300">
          {"Scenes only cover " + coveragePct + "% of audio. Re-plan scenes to fix timing."}
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        <button
          type="button"
          onClick={() => handleRender("draft")}
          disabled={!hasScenes || renderingDraft || !!activeJob}
          className="btn-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {renderingDraft ? (
            <span className="flex items-center gap-2">
              <Spinner /> Starting Draft Render...
            </span>
          ) : (
            "Render Draft (720p)"
          )}
        </button>

        <button
          type="button"
          onClick={() => handleRender("production")}
          disabled={!scenesReady || renderingProd || !!activeJob}
          className="btn-ghost cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {renderingProd ? (
            <span className="flex items-center gap-2">
              <Spinner /> Starting Production Render...
            </span>
          ) : (
            "Render Production (1080p)"
          )}
        </button>
      </div>

      {/* Help text */}
      {!hasScenes && (
        <div className="card text-center text-sm text-slate-400 mb-4">
          Plan scenes and generate images first, then render your video.
        </div>
      )}

      {/* Active render progress */}
      {activeJob && <ActiveRenderCard job={activeJob} projectId={projectId} />}

      {/* Completed/failed jobs */}
      {renderJobs.filter((j) => j.status === "complete" || j.status === "failed").length > 0 && (
        <div className="space-y-2">
          {renderJobs
            .filter((j) => j.status === "complete" || j.status === "failed")
            .map((job) => (
              <RenderJobCard key={job.id} job={job} projectId={projectId} />
            ))}
        </div>
      )}

      {/* Empty state */}
      {renderJobs.length === 0 && hasScenes && (
        <div className="card text-center text-sm text-slate-400">
          No renders yet. Click &ldquo;Render Draft&rdquo; to create a rough cut.
        </div>
      )}
    </section>
  );
}

// ─── Active Render Card ──────────────────────────────────────────

function ActiveRenderCard({
  job,
  projectId,
}: {
  job: RenderJobDTO;
  projectId: string;
}) {
  const progressPercent = Math.round(job.progress * 100);

  const phaseLabel =
    job.progress < 0.1
      ? "Queued"
      : job.progress < 0.2
        ? "Bundling..."
        : job.progress < 0.25
          ? "Preparing..."
          : job.progress < 0.9
            ? "Rendering frames..."
            : "Finalizing...";

  return (
    <div className="mb-4 bg-deep-800 rounded-lg border border-amber-500/30 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Spinner />
          <span className="text-sm font-medium text-amber-300">{phaseLabel}</span>
        </div>
        <span className="text-xs text-slate-400">
          {job.resolution} · {job.fps}fps
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-deep-700 rounded-full h-2 mb-1">
        <div
          className="bg-amber-500 h-2 rounded-full transition-all duration-700 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{progressPercent}%</span>
        <span>{job.format.toUpperCase()}</span>
      </div>
    </div>
  );
}

// ─── Completed/Failed Job Card ───────────────────────────────────

function RenderJobCard({
  job,
  projectId,
}: {
  job: RenderJobDTO;
  projectId: string;
}) {
  const isComplete = job.status === "complete";
  const isFailed = job.status === "failed";

  return (
    <div
      className={`bg-deep-800 rounded-lg border p-4 ${
        isComplete
          ? "border-teal-500/30"
          : isFailed
            ? "border-red-500/30"
            : "border-deep-600/50"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Status indicator */}
          {isComplete && (
            <span className="inline-flex items-center gap-1.5 text-xs text-teal-400">
              <CheckCircleIcon /> Complete
            </span>
          )}
          {isFailed && (
            <span className="inline-flex items-center gap-1.5 text-xs text-red-400">
              <ErrorIcon /> Failed
            </span>
          )}
          <span className="text-xs text-slate-400">
            {job.resolution} · {job.fps}fps · {job.format}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isComplete && job.exportPath && (
            <span className="text-xs text-teal-400/70">
              Saved to exports
            </span>
          )}
          <span className="text-xs text-slate-500">{formatDate(job.createdAt)}</span>
        </div>
      </div>

      {/* Error message */}
      {isFailed && job.error && (
        <p className="mt-2 text-xs text-red-400/70">{job.error}</p>
      )}
    </div>
  );
}

// ─── Helper Components ───────────────────────────────────────────

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
        clipRule="evenodd"
      />
    </svg>
  );
}
