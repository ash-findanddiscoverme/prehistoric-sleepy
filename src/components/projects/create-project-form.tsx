"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  
  PROJECT_TONES,
  THEME_PRESETS,
  STYLE_PRESETS,
  
  type ProjectTone,
  type ThemePreset,
  type StylePreset,
} from "@/types";

const THEME_LABELS: Record<string, string> = {
  "nature": "Nature",
  "urban": "Urban",
  "fantasy": "Fantasy",
  "sci-fi": "Sci-Fi",
  "documentary": "Documentary",
  "abstract": "Abstract",
  "vintage": "Vintage",
  "minimalist": "Minimalist",
  custom: "Custom",
};

const STYLE_LABELS: Record<string, string> = {
  photorealistic: "Photorealistic",
  "watercolor-illustration": "Watercolor Illustration",
  "oil-painting": "Oil Painting",
  "digital-art": "Digital Art",
  "anime": "Anime",
  "cinematic-4k": "Cinematic 4K",
  custom: "Custom",
};

const DURATION_PRESETS = [5, 10, 15, 30, 60] as const;

export function CreateProjectForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [targetDurationMin, setTargetDurationMin] = useState<number | null>(null);
  const [customDuration, setCustomDuration] = useState("");

  function selectPresetDuration(minutes: number) {
    setTargetDurationMin(minutes);
    setCustomDuration("");
  }

  function handleCustomDurationChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setCustomDuration(val);
    setTargetDurationMin(val ? parseInt(val, 10) : null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      title: formData.get("title") as string,
      description: (formData.get("description") as string) || undefined,
      topic: (formData.get("topic") as string) || undefined,
      tone: formData.get("tone") as ProjectTone,
      themePreset: formData.get("themePreset") as ThemePreset,
      stylePreset: formData.get("stylePreset") as StylePreset,
    };

    if (targetDurationMin && targetDurationMin > 0) {
      body.targetDurationMin = targetDurationMin;
    }

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to create project");
      }

      const project = await res.json();
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
      {error && (
        <div className="rounded-lg bg-red-900/30 border border-red-500/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-slate-300 mb-1">
          Project Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          placeholder="e.g. My Video Project"
          className="input w-full"
        />
      </div>

      <div>
        <label htmlFor="topic" className="block text-sm font-medium text-slate-300 mb-1">
          Topic / Idea
          <span className="text-slate-400 font-normal ml-1">(optional)</span>
        </label>
        <textarea
          id="topic"
          name="topic"
          rows={3}
          placeholder="Describe the topic or idea for your video narration..."
          className="input w-full resize-y"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="themePreset" className="block text-sm font-medium text-slate-300 mb-1">
            Theme Preset
          </label>
          <select
            id="themePreset"
            name="themePreset"
            className="input w-full"
          >
            {THEME_PRESETS.map((t) => (
              <option key={t} value={t}>
                {THEME_LABELS[t] ?? t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="stylePreset" className="block text-sm font-medium text-slate-300 mb-1">
            Style Preset
          </label>
          <select
            id="stylePreset"
            name="stylePreset"
            className="input w-full"
          >
            {STYLE_PRESETS.map((s) => (
              <option key={s} value={s}>
                {STYLE_LABELS[s] ?? s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="tone" className="block text-sm font-medium text-slate-300 mb-1">
          Narration Tone
        </label>
        <select
          id="tone"
          name="tone"
          className="input w-full capitalize"
        >
          {PROJECT_TONES.map((tone) => (
            <option key={tone} value={tone}>
              {tone}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Target Duration
          <span className="text-slate-400 font-normal ml-1">(optional)</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {DURATION_PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => selectPresetDuration(mins)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                targetDurationMin === mins && customDuration === ""
                  ? "bg-indigo-600 text-white"
                  : "bg-deep-700 text-slate-300 hover:bg-deep-600"
              }`}
            >
              {mins} min
            </button>
          ))}
          <input
            type="number"
            min={1}
            max={120}
            placeholder="Custom"
            value={customDuration}
            onChange={handleCustomDurationChange}
            className="input w-24 text-sm text-center"
          />
        </div>
        <input type="hidden" name="targetDurationMin" value={targetDurationMin ?? ""} />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-1">
          Description
          <span className="text-slate-400 font-normal ml-1">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          placeholder="Brief description of what this video should cover..."
          className="input w-full resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-primary cursor-pointer"
      >
        {loading ? "Creating..." : "Create Project"}
      </button>
    </form>
  );
}
