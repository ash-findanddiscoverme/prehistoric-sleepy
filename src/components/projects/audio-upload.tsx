"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { AUDIO_TYPES, type AudioType } from "@/types";

const ACCEPT = ".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a";

interface AudioUploadProps {
  projectId: string;
}

export function AudioUpload({ projectId }: AudioUploadProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [audioType, setAudioType] = useState<AudioType>("narration");
  const [label, setLabel] = useState("");

  function handleFileSelect(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];

    // Client-side size check (200MB)
    if (file.size > 200 * 1024 * 1024) {
      setError("File too large. Maximum size is 200 MB.");
      return;
    }

    setSelectedFile(file);
    setError(null);
  }

  async function handleUpload() {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("type", audioType);
    if (label.trim()) formData.append("label", label.trim());

    try {
      const res = await fetch(`/api/projects/${projectId}/audio`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Upload failed");
      }

      // Success — reset form and refresh page data
      setSelectedFile(null);
      setLabel("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-900/30 border border-red-500/30 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Drop zone / file picker */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`
          relative rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer
          ${dragOver
            ? "border-amber-500 bg-amber-500/5"
            : selectedFile
              ? "border-amber-500/50 bg-amber-500/5"
              : "border-deep-600 hover:border-deep-500 bg-deep-800"
          }
        `}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files)}
        />

        {selectedFile ? (
          <div>
            <p className="text-sm font-medium text-slate-100">{selectedFile.name}</p>
            <p className="text-xs text-slate-400 mt-1">
              {formatBytes(selectedFile.size)} · {selectedFile.type || "unknown type"}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedFile(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="mt-2 text-xs text-red-400 hover:text-red-300 cursor-pointer"
            >
              Remove
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-300">
              Drop an audio file here, or click to browse
            </p>
            <p className="text-xs text-slate-400 mt-1">
              MP3, WAV, or M4A · up to 200 MB
            </p>
          </div>
        )}
      </div>

      {/* Options row */}
      {selectedFile && (
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-400 mb-1">Type</label>
            <select
              value={audioType}
              onChange={(e) => setAudioType(e.target.value as AudioType)}
              className="input w-full"
            >
              {AUDIO_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Label <span className="text-slate-500">(optional)</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Main narration"
              className="input w-full"
            />
          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading}
            className="btn-primary cursor-pointer whitespace-nowrap"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
