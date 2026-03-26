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

export function CreateProjectForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const body = {
      title: formData.get("title") as string,
      description: (formData.get("description") as string) || undefined,
      
      tone: formData.get("tone") as ProjectTone,
      themePreset: formData.get("themePreset") as ThemePreset,
      stylePreset: formData.get("stylePreset") as StylePreset,
    };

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
