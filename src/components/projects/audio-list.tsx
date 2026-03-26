"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AudioAssetDTO } from "@/types";

interface AudioListProps {
  projectId: string;
  assets: AudioAssetDTO[];
}

export function AudioList({ projectId, assets }: AudioListProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(assetId: string) {
    if (!confirm("Delete this audio file? This cannot be undone.")) return;

    setDeletingId(assetId);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/audio?assetId=${assetId}`,
        { method: "DELETE" }
      );

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete");
        return;
      }

      router.refresh();
    } catch {
      alert("Failed to delete audio file");
    } finally {
      setDeletingId(null);
    }
  }

  if (assets.length === 0) {
    return (
      <div className="card text-center text-sm text-slate-400">
        No audio uploaded yet. Use the uploader above to add narration, music, or sound effects.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {assets.map((asset) => (
        <div
          key={asset.id}
          className="bg-deep-800 rounded-lg border border-deep-600/50 p-4 flex items-center justify-between group hover:bg-deep-750 hover:border-deep-500/50 transition-all duration-200"
        >
          <div className="flex items-center gap-3 min-w-0">
            <AudioTypeIcon type={asset.type} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-50 truncate">
                  {asset.filename}
                </span>
                {asset.label && (
                  <span className="text-xs text-slate-500 truncate">
                    ({asset.label})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400">
                <span className="capitalize font-medium text-slate-300">{asset.type}</span>
                <span>{asset.mimeType}</span>
                {asset.sizeBytes != null && <span>{formatBytes(asset.sizeBytes)}</span>}
                {asset.durationMs != null && <span>{formatDuration(asset.durationMs)}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleDelete(asset.id)}
            disabled={deletingId === asset.id}
            className="cursor-pointer opacity-0 group-hover:opacity-100 text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded transition-all duration-200 disabled:opacity-50"
          >
            {deletingId === asset.id ? "Deleting..." : "Delete"}
          </button>
        </div>
      ))}
    </div>
  );
}

function AudioTypeIcon({ type }: { type: string }) {
  const iconMap: Record<string, React.ReactNode> = {
    narration: (
      <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10 2a4 4 0 110 8 4 4 0 010-8zm0 8a5 5 0 100-10 5 5 0 000 10zm1 7H9a3 3 0 00-3 3v2h8v-2a3 3 0 00-3-3z" />
      </svg>
    ),
    music: (
      <svg className="w-5 h-5 text-teal-400" fill="currentColor" viewBox="0 0 20 20">
        <path d="M18 3a1 1 0 00-1.196-.15L7 8.07V4a2 2 0 00-2-2H3a2 2 0 00-2 2v12a2 2 0 002 2h2a2 2 0 002-2v-4.07l9.804 5.22A1 1 0 0018 17V3z" />
      </svg>
    ),
    sfx: (
      <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 20 20">
        <path d="M9 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" />
      </svg>
    ),
  };

  const defaultIcon = (
    <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
      <path d="M9 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" />
    </svg>
  );

  return (
    <span className="flex-shrink-0" title={type}>
      {iconMap[type] ?? defaultIcon}
    </span>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
