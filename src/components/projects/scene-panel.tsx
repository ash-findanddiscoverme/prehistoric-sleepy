"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SceneDTO, AudioAssetDTO, TranscriptDTO } from "@/types";

// ─── Props ───────────────────────────────────────────────────────

interface ScenePanelProps {
  projectId: string;
  scenes: SceneDTO[];
  transcript: TranscriptDTO | null;
  audioAssets: AudioAssetDTO[];
}

// ─── Main Panel ──────────────────────────────────────────────────

export function ScenePanel({
  projectId,
  scenes,
  transcript,
  audioAssets,
}: ScenePanelProps) {
  const router = useRouter();
  const [planning, setPlanning] = useState(false);
  const [generatingPrompts, setGeneratingPrompts] = useState(false);
  const [generatingAllImages, setGeneratingAllImages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [suggestingImages, setSuggestingImages] = useState(false);
  const [suggestions, setSuggestions] = useState<Record<string, Array<{ imageId: string; storagePath: string; score: number }>>>({});
  const hasSuggestions = Object.keys(suggestions).length > 0;

  const hasTranscript = !!transcript;
  const hasScenes = scenes.length > 0;
  const hasNarration = audioAssets.some((a) => a.type === "narration");
  const allPromptsReady = hasScenes && scenes.every((s) => s.prompt);
  const allComplete =
    hasScenes && scenes.every((s) => s.sceneStatus === "complete");
  const someHaveImages = hasScenes && scenes.some((s) => s.images.length > 0);

  function showSuccess(msg: string) {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  }

  async function handlePlanScenes() {
    setPlanning(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/plan`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to plan scenes");
        return;
      }
      showSuccess(`Planned ${data.sceneCount} scenes`);
      router.refresh();
    } catch {
      setError("Failed to plan scenes");
    } finally {
      setPlanning(false);
    }
  }

  async function handleGeneratePrompts() {
    setGeneratingPrompts(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/generate-prompts`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate prompts");
        return;
      }
      showSuccess(`Generated prompts for ${data.count} scenes`);
      router.refresh();
    } catch {
      setError("Failed to generate prompts");
    } finally {
      setGeneratingPrompts(false);
    }
  }

  async function handleGenerateAllImages() {
    setGeneratingAllImages(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/generate-images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countPerScene: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate images");
        return;
      }
      showSuccess(
        `Generated ${data.totalImages} images across ${data.scenesProcessed} scenes`
      );
      router.refresh();
    } catch {
      setError("Failed to generate images");
    } finally {
      setGeneratingAllImages(false);
    }
  }

  async function handleSuggestImages() {
    setSuggestingImages(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/suggest-images`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to suggest images");
        return;
      }
      setSuggestions(data.suggestions ?? {});
      const count = Object.keys(data.suggestions ?? {}).length;
      if (count > 0) {
        showSuccess("Found suggestions for " + count + " scenes from " + data.available + " library images");
      } else {
        showSuccess("No matching images found in library");
      }
    } catch {
      setError("Failed to suggest images");
    } finally {
      setSuggestingImages(false);
    }
  }

  async function handleAcceptSuggestion(sceneId: string, imageId: string) {
    try {
      const url = `/api/projects/${projectId}/scenes/${sceneId}/assign-image`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to assign image");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to assign image");
    }
  }

  async function handleSwapImage(sceneId: string, direction: "up" | "down", imageId?: string) {
    try {
      const url = `/api/projects/${projectId}/scenes/${sceneId}/swap-image`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction, imageId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to swap image");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to swap image");
    }
  }

  async function handleMoveImageToScene(imageId: string, targetSceneId: string) {
    try {
      const url = `/api/projects/${projectId}/scenes/${targetSceneId}/assign-image`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to move image");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to move image");
    }
  }

  return (
    <section className="mb-8">
      <h2 className="section-heading mb-3">
        Scenes
        {hasScenes && (
          <span className="ml-2 text-slate-400 font-normal">
            ({scenes.length})
          </span>
        )}
      </h2>

      {/* Error banner */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-900/30 border border-red-500/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Success banner */}
      {successMsg && (
        <div className="mb-4 rounded-lg bg-teal-900/30 border border-teal-500/30 p-4 text-sm text-teal-300">
          {successMsg}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 mb-4">
        <button
          type="button"
          onClick={handlePlanScenes}
          disabled={!hasTranscript || planning}
          className="btn-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {planning ? (
            <span className="flex items-center gap-2">
              <Spinner /> Planning...
            </span>
          ) : hasScenes ? (
            "Re-plan Scenes"
          ) : (
            "Plan Scenes from Transcript"
          )}
        </button>

        {hasScenes && (
          <button
            type="button"
            onClick={handleGeneratePrompts}
            disabled={generatingPrompts}
            className="btn-ghost cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingPrompts ? (
              <span className="flex items-center gap-2">
                <Spinner /> Generating Prompts...
              </span>
            ) : allPromptsReady ? (
              "Regenerate All Prompts"
            ) : (
              "Generate Image Prompts"
            )}
          </button>
        )}

        {allPromptsReady && (
          <button
            type="button"
            onClick={handleGenerateAllImages}
            disabled={generatingAllImages}
            className="btn-ghost cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingAllImages ? (
              <span className="flex items-center gap-2">
                <Spinner /> Generating Images...
              </span>
            ) : someHaveImages ? (
              "Regenerate All Images"
            ) : (
              "Generate All Images"
            )}
          </button>
        )}

        {hasScenes && (
          <button
            type="button"
            onClick={handleSuggestImages}
            disabled={suggestingImages}
            className="btn-ghost cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {suggestingImages ? (
              <span className="flex items-center gap-2">
                <Spinner /> Searching Library...
              </span>
            ) : hasSuggestions ? (
              "Re-suggest from Library"
            ) : (
              "Suggest from Library"
            )}
          </button>
        )}
      </div>

      {/* Pipeline progress summary */}
      {hasScenes && <ScenePipelineSummary scenes={scenes} />}

      {/* Help text when no transcript */}
      {!hasTranscript && (
        <div className="card text-center text-sm text-slate-400">
          {hasNarration
            ? "Transcribe your audio first, then plan scenes."
            : "Upload narration audio, transcribe it, then plan scenes."}
        </div>
      )}

      {/* Scene list */}
      {hasScenes && (
        <div className="space-y-4">
          {scenes.map((scene) => (
            <SceneCard key={scene.id} projectId={projectId} scene={scene} sceneIndex={scene.order} allScenes={scenes} candidates={suggestions[scene.id]} onAcceptSuggestion={handleAcceptSuggestion} onSwapImage={handleSwapImage} onMoveImageToScene={handleMoveImageToScene} />
          ))}
        </div>
      )}

      {/* Empty state with transcript */}
      {hasTranscript && !hasScenes && (
        <div className="card text-center text-sm text-slate-400">
          No scenes yet. Click &ldquo;Plan Scenes from Transcript&rdquo; to
          generate scene breakdowns.
        </div>
      )}

      {/* All approved */}
      {allComplete && (
        <div className="mt-4 rounded-lg bg-teal-900/20 border border-teal-500/20 p-4 text-center text-sm text-teal-300">
          All scenes approved and ready for rendering.
        </div>
      )}
    </section>
  );
}

// ─── Pipeline Summary ────────────────────────────────────────────

function ScenePipelineSummary({ scenes }: { scenes: SceneDTO[] }) {
  const planned = scenes.filter((s) => s.sceneStatus === "planned").length;
  const promptReady = scenes.filter(
    (s) => s.sceneStatus === "prompt_ready"
  ).length;
  const generating = scenes.filter(
    (s) => s.sceneStatus === "generating"
  ).length;
  const complete = scenes.filter((s) => s.sceneStatus === "complete").length;
  const total = scenes.length;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
      <StatusDot color="bg-slate-500" label="Planned" count={planned} />
      <StatusDot color="bg-indigo-400" label="Prompted" count={promptReady} />
      <StatusDot color="bg-amber-400" label="Generating" count={generating} />
      <StatusDot color="bg-teal-400" label="Complete" count={complete} />
      <span className="ml-auto text-slate-500">
        {complete}/{total} approved
      </span>
    </div>
  );
}

function StatusDot({
  color,
  label,
  count,
}: {
  color: string;
  label: string;
  count: number;
}) {
  if (count === 0) return null;
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block w-2 h-2 rounded-full ${color}`} />
      {count} {label}
    </span>
  );
}

// ─── Scene Card ──────────────────────────────────────────────────

function SceneCard({
  projectId,
  scene,
  sceneIndex,
  allScenes,
  candidates,
  onAcceptSuggestion,
  onSwapImage,
  onMoveImageToScene,
}: {
  projectId: string;
  scene: SceneDTO;
  sceneIndex: number;
  allScenes: SceneDTO[];
  candidates?: Array<{ imageId: string; storagePath: string; score: number }>;
  onAcceptSuggestion?: (sceneId: string, imageId: string) => void;
  onSwapImage?: (sceneId: string, direction: "up" | "down", imageId?: string) => void;
  onMoveImageToScene?: (imageId: string, targetSceneId: string) => void;
}) {
  const totalScenes = allScenes.length;
  const prevSceneId = sceneIndex > 0 ? allScenes.find((s) => s.order === sceneIndex - 1)?.id : undefined;
  const nextSceneId = sceneIndex < totalScenes - 1 ? allScenes.find((s) => s.order === sceneIndex + 1)?.id : undefined;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [regeneratingPrompt, setRegeneratingPrompt] = useState(false);
  const [approving, setApproving] = useState(false);
  const [prompt, setPrompt] = useState(scene.prompt ?? "");
  const [negativePrompt, setNegativePrompt] = useState(
    scene.negativePrompt ?? ""
  );
  const [expanded, setExpanded] = useState(false);
  const [browseIndex, setBrowseIndex] = useState(0);
  const [viewIndex, setViewIndex] = useState(0);

  const allImages = [...scene.images]
    .filter((img) => img.status === "complete")
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());


  const safeViewIndex = allImages.length > 0 ? Math.min(viewIndex, allImages.length - 1) : 0;
  if (safeViewIndex !== viewIndex) setViewIndex(safeViewIndex);

  const safeBrowseIndex = candidates && candidates.length > 0 ? Math.min(browseIndex, candidates.length - 1) : 0;
  if (safeBrowseIndex !== browseIndex) setBrowseIndex(safeBrowseIndex);

  const durationSec =
    scene.startMs != null && scene.endMs != null
      ? ((scene.endMs - scene.startMs) / 1000).toFixed(1)
      : null;

  const hasImages = allImages.length > 0;
  const hasPrompt = !!scene.prompt;

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/${scene.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, negativePrompt }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to save");
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      alert("Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateImage() {
    setGeneratingImage(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/${scene.id}/generate-image`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ count: 1 }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to generate image");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to generate image");
    } finally {
      setGeneratingImage(false);
    }
  }

  async function handleApprove() {
    setApproving(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/${scene.id}/approve`,
        { method: "POST" }
      );
      if (!res.ok) {
        alert("Failed to approve scene");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to approve scene");
    } finally {
      setApproving(false);
    }
  }

  async function handleRegeneratePrompt() {
    setRegeneratingPrompt(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/scenes/${scene.id}/generate-prompt`,
        { method: "POST" }
      );
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to regenerate prompt");
        return;
      }
      router.refresh();
    } catch {
      alert("Failed to regenerate prompt");
    } finally {
      setRegeneratingPrompt(false);
    }
  }

  return (
    <div className="bg-deep-800 rounded-lg border border-deep-600/50 overflow-hidden hover:border-deep-500/50 transition-all duration-200">
      {allImages.length > 0 && (
        <div className="border-b border-deep-600 relative group">
          <div className="flex items-center">
            {allImages.length > 1 && (
              <button type="button" onClick={() => setViewIndex((viewIndex - 1 + allImages.length) % allImages.length)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"><ChevronLeftIcon /></button>
            )}
            <div className="flex-1 relative">
              <img src={`/api/projects/${projectId}/images/${allImages[safeViewIndex].id}`}
                alt={"Scene " + (scene.order + 1)} className="w-full h-auto" />
              {allImages.length > 1 && (
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-deep-900 bg-opacity-80 text-xs text-slate-300">
                  {safeViewIndex + 1} of {allImages.length}
                  {safeViewIndex === 0 && <span className="ml-1 text-teal-400">primary</span>}
                </div>
              )}
            </div>
            {allImages.length > 1 && (
              <button type="button" onClick={() => setViewIndex((viewIndex + 1) % allImages.length)}
                className="p-2 text-slate-400 hover:text-white cursor-pointer"><ChevronRightIcon /></button>
            )}
          </div>
          <div className="absolute bottom-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {safeViewIndex > 0 && (
              <button type="button"
                onClick={async () => {
                  await fetch(`/api/projects/${projectId}/scenes/${scene.id}/set-primary-image`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ imageId: allImages[safeViewIndex].id }),
                  });
                  setViewIndex(0);
                  router.refresh();
                }}
                className="px-2 py-1 rounded bg-deep-900 bg-opacity-80 text-xs text-teal-300 hover:text-teal-200 cursor-pointer"
              >Set as Primary</button>
            )}
            <button type="button" onClick={() => onSwapImage?.(scene.id, "up", allImages[safeViewIndex]?.id)} disabled={sceneIndex < 1}
              className="p-1 rounded bg-deep-900 bg-opacity-80 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Move to previous scene"><ArrowUpIcon /></button>
            <button type="button" onClick={() => onSwapImage?.(scene.id, "down", allImages[safeViewIndex]?.id)} disabled={sceneIndex >= totalScenes - 1}
              className="p-1 rounded bg-deep-900 bg-opacity-80 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Move to next scene"><ArrowDownIcon /></button>
          </div>
        </div>
      )}

      {expanded && candidates && candidates.length > 0 && (
        <div className="border-b border-indigo-500 bg-indigo-950 p-2">
          <div className="flex items-center gap-1 mb-1.5">
            <span className="text-xs font-medium text-indigo-300">Suggested</span>
            <span className="text-xs text-indigo-400">{candidates.length} options</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {candidates.map((c, idx) => (
              <div key={c.imageId} className="relative group rounded overflow-hidden bg-deep-900 cursor-pointer"
                onClick={() => onAcceptSuggestion?.(scene.id, c.imageId)}>
                <img src={`/api/projects/${projectId}/images/${c.imageId}`} alt={"Option " + (idx + 1)}
                  className="w-full h-16 object-cover" />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-deep-900 bg-opacity-60">
                  <span className="text-xs text-white font-medium">Use</span>
                </div>
                <div className="absolute top-0.5 right-0.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button type="button" onClick={(e) => { e.stopPropagation(); if (prevSceneId) onMoveImageToScene?.(c.imageId, prevSceneId); }}
                    disabled={!prevSceneId}
                    className="p-0.5 rounded bg-deep-900 bg-opacity-80 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
                    <ArrowUpIcon /></button>
                  <button type="button" onClick={(e) => { e.stopPropagation(); if (nextSceneId) onMoveImageToScene?.(c.imageId, nextSceneId); }}
                    disabled={!nextSceneId}
                    className="p-0.5 rounded bg-deep-900 bg-opacity-80 text-white hover:text-amber-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
                    <ArrowDownIcon /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}



      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-2 text-sm font-medium text-slate-100 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronIcon expanded={expanded} />
            {scene.order + 1}. {scene.title}
          </button>
          <div className="flex items-center gap-2">
            <SceneStatusBadge status={scene.sceneStatus} />
            {durationSec && (
              <span className="text-xs text-slate-400">{durationSec}s</span>
            )}
          </div>
        </div>

        {/* Narration preview (always visible) */}
        <p
          className={`text-sm text-slate-300 mb-2 ${expanded ? "" : "line-clamp-2"}`}
        >
          {scene.narration}
        </p>

        {/* Expanded details */}
        {expanded && (
          <div className="space-y-3 mt-3">
            {/* Summary & Visual Brief */}
            {scene.summary && (
              <DetailRow label="Summary" value={scene.summary} />
            )}
            {scene.visualBrief && (
              <DetailRow label="Visual Brief" value={scene.visualBrief} />
            )}

            {/* Timing */}
            {scene.startMs != null && scene.endMs != null && (
              <DetailRow
                label="Timing"
                value={`${(scene.startMs / 1000).toFixed(1)}s — ${(scene.endMs / 1000).toFixed(1)}s (${durationSec}s)`}
              />
            )}

            {/* Transition */}
            <DetailRow label="Transition" value={scene.transitionType} />

            {/* Prompt section */}
            {hasPrompt && !editing && (
              <div className="bg-deep-900/50 rounded-lg p-3 border border-deep-600/30">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-500 uppercase tracking-wide">
                    Image Prompt
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRegeneratePrompt}
                      disabled={regeneratingPrompt}
                      className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {regeneratingPrompt ? "Regenerating..." : "Regenerate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-300">{scene.prompt}</p>
                {scene.negativePrompt && (
                  <p className="mt-1 text-xs text-red-400/70">
                    Negative: {scene.negativePrompt}
                  </p>
                )}
              </div>
            )}

            {/* Editing mode */}
            {editing && (
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Image Prompt
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                    className="input w-full text-xs resize-y"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Negative Prompt
                  </label>
                  <textarea
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    rows={2}
                    className="input w-full text-xs resize-y"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary text-xs cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setPrompt(scene.prompt ?? "");
                      setNegativePrompt(scene.negativePrompt ?? "");
                    }}
                    className="btn-ghost text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-deep-600/30">
              {hasPrompt && (
                <button
                  type="button"
                  onClick={handleGenerateImage}
                  disabled={generatingImage}
                  className="btn-ghost text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generatingImage ? (
                    <span className="flex items-center gap-1.5">
                      <Spinner /> Generating...
                    </span>
                  ) : hasImages ? (
                    "Regenerate Image"
                  ) : (
                    "Generate Image"
                  )}
                </button>
              )}

              {hasImages && scene.sceneStatus !== "complete" && (
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={approving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-teal-600/20 text-teal-300 border border-teal-500/30 hover:bg-teal-600/30 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {approving ? (
                    <span className="flex items-center gap-1.5">
                      <Spinner /> Approving...
                    </span>
                  ) : (
                    <>
                      <CheckIcon /> Approve Scene
                    </>
                  )}
                </button>
              )}

              {scene.sceneStatus === "complete" && (
                <span className="inline-flex items-center gap-1.5 text-xs text-teal-400">
                  <CheckIcon /> Approved
                </span>
              )}
            </div>
          </div>
        )}

        {/* Collapsed quick actions */}
        {!expanded && hasPrompt && (
          <div className="flex items-center gap-2 mt-1">
            {!hasImages && (
              <button
                type="button"
                onClick={handleGenerateImage}
                disabled={generatingImage}
                className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors disabled:opacity-50"
              >
                {generatingImage ? "Generating..." : "Generate Image"}
              </button>
            )}
            {hasImages && scene.sceneStatus !== "complete" && (
              <button
                type="button"
                onClick={handleApprove}
                disabled={approving}
                className="text-xs text-teal-400 hover:text-teal-300 cursor-pointer transition-colors disabled:opacity-50"
              >
                {approving ? "Approving..." : "Approve"}
              </button>
            )}
            {hasImages && (
              <span className="text-xs text-slate-500">
                {scene.images.length} image
                {scene.images.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Image Gallery ───────────────────────────────────────────────

function SceneImageGallery({
  projectId,
  scene,
}: {
  projectId: string;
  scene: SceneDTO;
}) {
  const completeImages = scene.images.filter(
    (img) => img.status === "complete"
  );
  const failedImages = scene.images.filter((img) => img.status === "failed");

  if (completeImages.length === 0 && failedImages.length === 0) return null;

  return (
    <div className="p-3">
      {/* Images grid */}
      {completeImages.length > 0 && (
        <div
          className={`grid gap-2 ${completeImages.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {completeImages.map((img) => (
            <div
              key={img.id}
              className="relative group rounded-md overflow-hidden bg-deep-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/projects/${projectId}/images/${img.id}`}
                alt={`Scene ${scene.order + 1} — ${scene.title}`}
                className="w-full h-auto object-cover"
                loading="lazy"
              />
              {/* Overlay with metadata */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <div className="absolute bottom-0 left-0 right-0 p-2">
                  <div className="flex items-center justify-between text-xs text-white/70">
                    <span>
                      {img.width && img.height
                        ? `${img.width}×${img.height}`
                        : ""}
                    </span>
                    <span>{img.provider ?? "unknown"}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Failed images */}
      {failedImages.length > 0 && (
        <div className="mt-2">
          {failedImages.map((img) => (
            <div
              key={img.id}
              className="text-xs text-red-400/70 bg-red-900/20 rounded-md p-2"
            >
              Generation failed{img.error ? `: ${img.error}` : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Helper Components ───────────────────────────────────────────

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-xs">
      <span className="text-slate-500 uppercase tracking-wide">{label}:</span>{" "}
      <span className="text-slate-300">{value}</span>
    </div>
  );
}

function SceneStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    planned: "bg-slate-700/50 text-slate-300",
    prompt_ready: "bg-indigo-900/40 text-indigo-300 border-indigo-500/30",
    generating: "bg-amber-900/40 text-amber-300 border-amber-500/30",
    complete: "bg-teal-900/40 text-teal-300 border-teal-500/30",
  };

  const labels: Record<string, string> = {
    planned: "Planned",
    prompt_ready: "Prompt Ready",
    generating: "Generating",
    complete: "Complete",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-transparent ${styles[status] ?? styles.planned}`}
    >
      {labels[status] ?? status}
    </span>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${expanded ? "rotate-90" : ""}`}
      viewBox="0 0 20 20"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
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

function ArrowUpIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
    </svg>
  );
}

function ArrowDownIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
    </svg>
  );
}
