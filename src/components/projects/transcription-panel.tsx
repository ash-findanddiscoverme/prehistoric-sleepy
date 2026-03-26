"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TranscriptDTO, AudioAssetDTO } from "@/types";

interface TranscriptionPanelProps {
  projectId: string;
  transcript: TranscriptDTO | null;
  audioAssets: AudioAssetDTO[];
}

type PanelStatus = "idle" | "transcribing" | "success" | "error";

export function TranscriptionPanel({
  projectId,
  transcript,
  audioAssets,
}: TranscriptionPanelProps) {
  const router = useRouter();
  const [status, setStatus] = useState<PanelStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string>("");

  const narrationAssets = audioAssets.filter((a) => a.type === "narration");
  const hasNarration = narrationAssets.length > 0;

  async function handleTranscribe() {
    setStatus("transcribing");
    setError(null);

    try {
      const body: Record<string, string> = {};
      if (selectedAssetId) {
        body.audioAssetId = selectedAssetId;
      }

      const res = await fetch(`/api/projects/${projectId}/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Transcription failed");
      }

      setStatus("success");
      router.refresh();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Transcription failed");
    }
  }

  return (
    <section className="mb-8">
      <h2 className="section-heading mb-3">
        Transcript
        {transcript && (
          <span className="ml-2 text-slate-400 font-normal lowercase">
            v{transcript.version}
            {transcript.provider && ` · ${transcript.provider}`}
          </span>
        )}
      </h2>

      {/* Action bar */}
      {hasNarration && (
        <div className="flex items-end gap-3 mb-4">
          {narrationAssets.length > 1 && (
            <div className="flex-1 max-w-xs">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Audio source
              </label>
              <select
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="input w-full"
              >
                <option value="">Auto (first narration)</option>
                {narrationAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label || a.filename}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleTranscribe}
            disabled={status === "transcribing"}
            className="btn-primary cursor-pointer whitespace-nowrap"
          >
            {status === "transcribing"
              ? "Transcribing..."
              : transcript
                ? "Re-transcribe"
                : "Transcribe Audio"}
          </button>
        </div>
      )}

      {/* Status messages */}
      {status === "transcribing" && (
        <div className="rounded-lg bg-indigo-900/30 border border-indigo-500/30 p-4 mb-4">
          <div className="flex items-center gap-3">
            <LoadingSpinner />
            <div>
              <p className="text-sm font-medium text-indigo-300">
                Transcribing audio...
              </p>
              <p className="text-xs text-indigo-300/70 mt-0.5">
                This may take a moment depending on file length.
              </p>
            </div>
          </div>
        </div>
      )}

      {status === "error" && error && (
        <div className="rounded-lg bg-red-900/30 border border-red-500/30 p-3 text-sm text-red-300 mb-4">
          {error}
        </div>
      )}

      {status === "success" && !transcript && (
        <div className="rounded-lg bg-teal-900/30 border border-teal-500/30 p-3 text-sm text-teal-300 mb-4">
          Transcription complete! Refreshing...
        </div>
      )}

      {/* No narration warning */}
      {!hasNarration && !transcript && (
        <div className="bg-deep-800 rounded-lg border border-deep-600/50 p-6 text-center text-sm text-slate-400">
          Upload a narration audio file first to enable transcription.
        </div>
      )}

      {/* Transcript display */}
      {transcript && <TranscriptDisplay transcript={transcript} />}
    </section>
  );
}

// ─── Transcript display sub-component ──────────────────────────

function TranscriptDisplay({ transcript }: { transcript: TranscriptDTO }) {
  const [showTimings, setShowTimings] = useState(false);
  const hasTimings = transcript.wordTimings && transcript.wordTimings.length > 0;

  return (
    <div className="bg-deep-800 rounded-lg border border-deep-600/50 overflow-hidden shadow-card">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-deep-750 border-b border-deep-600/50">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>Version {transcript.version}</span>
          {transcript.provider && (
            <>
              <span className="text-slate-500">·</span>
              <span className="capitalize">{transcript.provider} provider</span>
            </>
          )}
          {hasTimings && (
            <>
              <span className="text-slate-500">·</span>
              <span>{transcript.wordTimings!.length} timed segments</span>
            </>
          )}
        </div>
        {hasTimings && (
          <button
            type="button"
            onClick={() => setShowTimings(!showTimings)}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer transition-colors duration-200"
          >
            {showTimings ? "Hide timings" : "Show timings"}
          </button>
        )}
      </div>

      {/* Transcript text */}
      <div className="p-4">
        <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
          {transcript.fullText}
        </p>
      </div>

      {/* Word timings table */}
      {showTimings && hasTimings && (
        <div className="border-t border-deep-600/50 px-4 py-3 max-h-64 overflow-y-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 text-left">
                <th className="pb-1 font-medium">Word</th>
                <th className="pb-1 font-medium">Start</th>
                <th className="pb-1 font-medium">End</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {transcript.wordTimings!.slice(0, 100).map((wt, i) => (
                <tr key={i} className="border-t border-deep-700/30">
                  <td className="py-0.5">{wt.word}</td>
                  <td className="py-0.5">{formatMs(wt.startMs)}</td>
                  <td className="py-0.5">{formatMs(wt.endMs)}</td>
                </tr>
              ))}
              {transcript.wordTimings!.length > 100 && (
                <tr className="border-t border-deep-700/30">
                  <td colSpan={3} className="py-1 text-slate-500 italic">
                    ...and {transcript.wordTimings!.length - 100} more
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────

function formatMs(ms: number): string {
  const totalSec = ms / 1000;
  const min = Math.floor(totalSec / 60);
  const sec = (totalSec % 60).toFixed(1);
  return `${min}:${sec.padStart(4, "0")}`;
}

function LoadingSpinner() {
  return (
    <svg
      className="animate-spin h-5 w-5 text-indigo-400"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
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
