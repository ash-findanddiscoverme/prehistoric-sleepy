"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ScriptSectionDTO, SceneDTO } from "@/types";

interface ScriptPanelProps {
  projectId: string;
  topic: string | null;
  targetDurationMin: number | null;
  scriptStatus: string;
  scriptSections: ScriptSectionDTO[];
  scenes: SceneDTO[];
  voiceId: string | null;
  voiceSpeed: number | null;
  audioAssets: Array<{ id: string; type: string; filename: string; label: string | null; sizeBytes: number | null; durationMs: number | null; createdAt: string }>;
}

function countWords(text: string): number {
  return text.trim().split(" ").filter(Boolean).length;
}

export function ScriptPanel({
  projectId,
  topic,
  targetDurationMin,
  scriptStatus,
  scriptSections,
  scenes,
  voiceId,
  voiceSpeed,
  audioAssets,
}: ScriptPanelProps) {
  const router = useRouter();
  const [generatingOutline, setGeneratingOutline] = useState(false);
  const [generatingContent, setGeneratingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editContent, setEditContent] = useState("");
  const [voices, setVoices] = useState<Array<{ id: string; name: string; category: string }>>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [selectedVoiceId, setSelectedVoiceId] = useState(voiceId ?? "");
  const [speed, setSpeed] = useState(voiceSpeed ?? 1.0);

  const hasSections = scriptSections.length > 0;
  const totalWords = scriptSections.reduce((sum, s) => {
    return sum + (s.content ? countWords(s.content) : 0);
  }, 0);
  const estimatedMin = Math.round((totalWords / (150 * speed)) * 10) / 10;

  function getSectionScenes(sectionId: string) {
    return scenes.filter((s) => s.scriptSectionId === sectionId);
  }

  function showSuccess(msg: string) {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  }

  async function loadVoices() {
    setLoadingVoices(true);
    try {
      const res = await fetch("/api/elevenlabs/voices");
      const data = await res.json();
      if (data.voices) setVoices(data.voices);
    } catch { /* ignore */ }
    finally { setLoadingVoices(false); }
  }

  async function saveVoiceSettings(newVoiceId?: string, newSpeed?: number) {
    const url = "/api/projects/" + projectId + "/voice-settings";
    await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        voiceId: newVoiceId ?? selectedVoiceId,
        voiceSpeed: newSpeed ?? speed,
      }),
    });
    router.refresh();
  }

  async function handleGenerateOutline() {
    setGeneratingOutline(true);
    setError(null);
    try {
      const url = "/api/projects/" + projectId + "/script/outline";
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate outline");
        return;
      }
      showSuccess("Generated outline with " + data.sectionCount + " sections");
      router.refresh();
    } catch {
      setError("Failed to generate outline");
    } finally {
      setGeneratingOutline(false);
    }
  }

  async function handleGenerateContent() {
    setGeneratingContent(true);
    setError(null);
    try {
      const url = "/api/projects/" + projectId + "/script/generate";
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate script");
        return;
      }
      showSuccess("Script content generated");
      router.refresh();
    } catch {
      setError("Failed to generate script");
    } finally {
      setGeneratingContent(false);
    }
  }


  function startEditing(section: ScriptSectionDTO) {
    setEditingSection(section.id);
    setEditTitle(section.title);
    setEditSummary(section.summary ?? "");
    setEditContent(section.content ?? "");
  }

  async function handleSaveSection(sectionId: string) {
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + sectionId;
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle, summary: editSummary, content: editContent }),
      });
      if (!res.ok) { alert("Failed to save section"); return; }
      setEditingSection(null);
      router.refresh();
    } catch { alert("Failed to save section"); }
  }

  async function handleDeleteSection(sectionId: string) {
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + sectionId;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) { alert("Failed to delete section"); return; }
      router.refresh();
    } catch { alert("Failed to delete section"); }
  }

  async function handleAddSection() {
    try {
      const url = "/api/projects/" + projectId + "/script/sections";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Section" }),
      });
      if (!res.ok) { alert("Failed to add section"); return; }
      router.refresh();
    } catch { alert("Failed to add section"); }
  }

  async function handleReviseSection(sectionId: string, feedback: string) {
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + sectionId + "/revise";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback }),
      });
      if (!res.ok) { alert("Failed to revise section"); return; }
      showSuccess("Section revised");
      router.refresh();
    } catch { alert("Failed to revise section"); }
  }

  async function handleMoveSection(sectionId: string, direction: "up" | "down") {
    const idx = scriptSections.findIndex((s) => s.id === sectionId);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= scriptSections.length) return;

    const newOrder = [...scriptSections.map((s) => s.id)];
    [newOrder[idx], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[idx]];

    try {
      const url = "/api/projects/" + projectId + "/script/sections/reorder";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionIds: newOrder }),
      });
      if (!res.ok) { alert("Failed to reorder"); return; }
      router.refresh();
    } catch { alert("Failed to reorder"); }
  }

  async function handleGenerateSectionContent(sectionId: string) {
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + sectionId + "/generate";
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) { const data = await res.json(); alert(data.error ?? "Failed to generate"); return; }
      router.refresh();
    } catch { alert("Failed to generate content"); }
  }

  async function handleGenerateSectionNarration(sectionId: string) {
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + sectionId + "/narrate";
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to generate narration");
        return;
      }
      showSuccess("Section narration generated");
      router.refresh();
    } catch { alert("Failed to generate narration"); }
  }

  return (
    <section className="mb-8">
      <h2 className="section-heading mb-3">
        Script
        {hasSections && (
          <span className="ml-2 text-slate-400 font-normal">
            ({scriptSections.length} sections)
          </span>
        )}
      </h2>

      {error && (
        <div className="mb-4 rounded-lg bg-red-950 border border-red-800 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 rounded-lg bg-teal-950 border border-teal-800 p-4 text-sm text-teal-300">
          {successMsg}
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        {topic && (
          <button
            type="button"
            onClick={handleGenerateOutline}
            disabled={generatingOutline}
            className="btn-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingOutline ? (
              <span className="flex items-center gap-2"><Spinner /> Generating Outline...</span>
            ) : hasSections ? "Regenerate Outline" : "Generate Outline"}
          </button>
        )}

        {hasSections && (scriptStatus === "outlined" || scriptStatus === "complete") && (
          <button
            type="button"
            onClick={handleGenerateContent}
            disabled={generatingContent}
            className="btn-ghost cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingContent ? (
              <span className="flex items-center gap-2"><Spinner /> Generating Script...</span>
            ) : scriptStatus === "complete" ? "Regenerate Script Content" : "Generate Script Content"}
          </button>
        )}

      </div>

      {topic && (
        <div className="mb-4 text-sm text-slate-400">
          <span className="text-slate-500 uppercase text-xs tracking-wide">Topic: </span>
          {topic}
          {targetDurationMin && (
            <span className="ml-4 text-slate-500">
              {"Target: " + targetDurationMin + " min (~" + (targetDurationMin * Math.round(150 * speed)) + " words)"}
            </span>
          )}
        </div>
      )}

      <div className="mb-4 bg-deep-800 rounded-lg border border-deep-600/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-slate-500 uppercase tracking-wide">Voice Settings</span>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-48">
            <label className="block text-xs text-slate-400 mb-1">Voice</label>
            <div className="flex gap-2">
              <select
                value={selectedVoiceId}
                onChange={(e) => {
                  setSelectedVoiceId(e.target.value);
                  saveVoiceSettings(e.target.value, undefined);
                }}
                className="input flex-1 text-sm"
              >
                <option value="">Select a voice...</option>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>{v.name} ({v.category})</option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadVoices}
                disabled={loadingVoices}
                className="btn-ghost text-xs cursor-pointer disabled:opacity-50"
              >
                {loadingVoices ? "Loading..." : voices.length > 0 ? "Refresh" : "Load Voices"}
              </button>
            </div>
          </div>
          <div className="w-48">
            <label className="block text-xs text-slate-400 mb-1">
              {"Speed: " + speed.toFixed(1) + "x (" + Math.round(150 * speed) + " wpm)"}
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={speed}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setSpeed(val);
              }}
              onMouseUp={() => saveVoiceSettings(undefined, speed)}
              onTouchEnd={() => saveVoiceSettings(undefined, speed)}
              className="w-full"
            />
          </div>
        </div>
      </div>


      {hasSections && totalWords > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <span>{scriptSections.length} sections</span>
          <span>{totalWords} words</span>
          <span>{"~" + estimatedMin + " min narration"}</span>
          {targetDurationMin && (
            <span className={estimatedMin >= targetDurationMin * 0.9 ? "text-teal-400" : "text-amber-400"}>
              {Math.round((estimatedMin / targetDurationMin) * 100) + "% of target"}
            </span>
          )}
        </div>
      )}

      {!topic && (
        <div className="card text-center text-sm text-slate-400">
          Add a topic to your project to start creating a script.
        </div>
      )}

      {hasSections && (
        <div className="space-y-3">
          {scriptSections.map((section, index) => (
            <SectionCard
              key={section.id}
              section={section}
              sectionScenes={getSectionScenes(section.id)}
              isEditing={editingSection === section.id}
              editTitle={editTitle}
              editSummary={editSummary}
              editContent={editContent}
              onEditTitle={setEditTitle}
              onEditSummary={setEditSummary}
              onEditContent={setEditContent}
              onStartEdit={() => startEditing(section)}
              onSave={() => handleSaveSection(section.id)}
              onCancel={() => setEditingSection(null)}
              onDelete={() => handleDeleteSection(section.id)}
              onGenerateContent={() => handleGenerateSectionContent(section.id)}
              onGenerateNarration={() => handleGenerateSectionNarration(section.id)}
              onRevise={handleReviseSection}
              onMoveUp={() => handleMoveSection(section.id, "up")}
              onMoveDown={() => handleMoveSection(section.id, "down")}
              isFirst={index === 0}
              isLast={index === scriptSections.length - 1}
              projectId={projectId}
              audioAssets={audioAssets}
            />
          ))}

          <button
            type="button"
            onClick={handleAddSection}
            className="w-full py-2 rounded-lg border border-dashed border-deep-500 text-sm text-slate-400 hover:text-slate-300 hover:border-deep-400 cursor-pointer transition-colors"
          >
            + Add Section
          </button>
        </div>
      )}
    </section>
  );
}

function SectionCard({
  section, sectionScenes, isEditing, editTitle, editSummary, editContent,
  onEditTitle, onEditSummary, onEditContent, onStartEdit, onSave, onCancel, onDelete,
  onRevise, onMoveUp, onMoveDown, isFirst, isLast, onGenerateContent, onGenerateNarration, projectId, audioAssets,
}: {
  section: ScriptSectionDTO;
  sectionScenes: SceneDTO[];
  isEditing: boolean;
  editTitle: string;
  editSummary: string;
  editContent: string;
  onEditTitle: (v: string) => void;
  onEditSummary: (v: string) => void;
  onEditContent: (v: string) => void;
  onStartEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onRevise: (sectionId: string, feedback: string) => Promise<void>;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  onGenerateContent: () => void;
  onGenerateNarration: () => void;
  projectId: string;
  audioAssets: Array<{ id: string; type: string; createdAt: string }>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [isRevising, setIsRevising] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const [buildingScenes, setBuildingScenes] = useState(false);
  const [generatingImages, setGeneratingImages] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [matchPercent, setMatchPercent] = useState<number | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderJobId, setRenderJobId] = useState<string | null>(null);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderPhase, setRenderPhase] = useState<string | null>(null);
  const router = useRouter();
  const wordCount = section.content ? countWords(section.content) : 0;
  const sectionAudio = audioAssets.find((a) => a.id === section.audioAssetId);
  const narrationOutdated = sectionAudio 
    && new Date(section.updatedAt) > new Date(sectionAudio.createdAt)
    && !section.narrationVerified;

  async function handleBuildScenes() {
    setBuildingScenes(true);
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + section.id + "/build-scenes";
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? "Failed to build scenes"); return; }
      router.refresh();
    } catch { alert("Failed to build scenes"); }
    finally { setBuildingScenes(false); }
  }

  async function handleGenerateAllSectionImages() {
    setGeneratingImages(true);
    try {
      for (const scene of sectionScenes) {
        if (scene.prompt && scene.images.filter((i) => i.status === "complete").length === 0) {
          const url = "/api/projects/" + projectId + "/scenes/" + scene.id + "/generate-image";
          await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ count: 1 }),
          });
        }
      }
      router.refresh();
    } catch { alert("Failed to generate images"); }
    finally { setGeneratingImages(false); }
  }

  async function handleVerifyNarration() {
    setVerifying(true);
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + section.id + "/verify-narration";
      const res = await fetch(url, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? "Verification failed"); return; }
      setMatchPercent(data.similarity);
      router.refresh();
    } catch { alert("Verification failed"); }
    finally { setVerifying(false); }
  }

  async function handleRenderSection() {
    setRendering(true);
    setRenderProgress(0);
    setRenderPhase("Starting...");
    try {
      const url = "/api/projects/" + projectId + "/script/sections/" + section.id + "/render";
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quality: "draft" }) });
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? "Failed to start render"); setRendering(false); return; }
      setRenderJobId(data.jobId);
      pollRenderProgress(data.jobId);
    } catch { alert("Failed to start render"); setRendering(false); }
  }

  async function pollRenderProgress(jobId: string) {
    const poll = async () => {
      try {
        const url = "/api/projects/" + projectId + "/render/" + jobId;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        setRenderProgress(data.progress ?? 0);
        if (data.metadata) {
          try {
            const meta = JSON.parse(data.metadata);
            if (meta.phase) setRenderPhase(meta.phase);
          } catch {}
        }
        if (data.status === "complete") {
          setRendering(false);
          setRenderPhase(null);
          router.refresh();
          return;
        }
        if (data.status === "failed") {
          setRendering(false);
          setRenderPhase(null);
          alert("Render failed: " + (data.error ?? "Unknown error"));
          return;
        }
        setTimeout(poll, 3000);
      } catch {
        setTimeout(poll, 5000);
      }
    };
    setTimeout(poll, 2000);
  }

  if (isEditing) {
    return (
      <div id={"section-" + section.order} className="bg-deep-800 rounded-lg border border-indigo-500 p-4 space-y-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Title</label>
          <input type="text" value={editTitle} onChange={(e) => onEditTitle(e.target.value)} className="input w-full text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Summary</label>
          <textarea value={editSummary} onChange={(e) => onEditSummary(e.target.value)} rows={2} className="input w-full text-sm resize-y" />
        </div>
        {(section.content || editContent) && (
          <div>
            <label className="block text-xs text-slate-400 mb-1">Content</label>
            <textarea value={editContent} onChange={(e) => onEditContent(e.target.value)} rows={8} className="input w-full text-sm resize-y" />
          </div>
        )}
        <div className="flex items-center gap-2">
          <button type="button" onClick={onSave} className="btn-primary text-xs cursor-pointer">Save</button>
          <button type="button" onClick={onCancel} className="btn-ghost text-xs cursor-pointer">Cancel</button>
          <button type="button" onClick={onDelete} className="ml-auto text-xs text-red-400 hover:text-red-300 cursor-pointer">Delete Section</button>
        </div>
      </div>
    );
  }

  return (
    <div id={"section-" + section.order} className="bg-deep-800 rounded-lg border border-deep-600/50 p-4">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{section.order + 1}.</span>
          <span className="text-sm font-medium text-slate-100">{section.title}</span>
          {section.targetWords && (
            <span className="text-xs text-slate-500 bg-deep-700 px-1.5 py-0.5 rounded">
              {"~" + section.targetWords + "w"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onMoveUp} disabled={isFirst}
            className="p-0.5 text-slate-500 hover:text-slate-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
          </button>
          <button type="button" onClick={onMoveDown} disabled={isLast}
            className="p-0.5 text-slate-500 hover:text-slate-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
          </button>
          <button type="button" onClick={onStartEdit} className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">Edit</button>
        </div>
      </div>

      {section.summary && <p className="text-xs text-slate-400 mb-2">{section.summary}</p>}

      {!section.content && (
        <button type="button" disabled={generating}
          onClick={async () => { setGenerating(true); await onGenerateContent(); setGenerating(false); }}
          className="mt-2 btn-ghost text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >{generating ? "Generating..." : "Generate Content"}</button>
      )}

      {section.content && (
        <div className="mt-2 bg-deep-900/50 rounded p-3 border border-deep-600/30">
          <p className={"text-xs text-slate-300 whitespace-pre-wrap" + (expanded ? "" : " line-clamp-3")}>
            {section.content}
          </p>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {wordCount + " words"}
              {section.targetWords ? " / " + section.targetWords + " target" : ""}
            </span>
            <button type="button" onClick={() => setExpanded(!expanded)} className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">
              {expanded ? "Show less" : "Show more"}
            </button>
          </div>
        </div>
      )}

      {section.content && (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Give feedback to revise this section..."
            className="input flex-1 text-xs"
            onKeyDown={async (e) => {
              if (e.key === "Enter") {
                if (!feedbackText.trim()) return;
                setIsRevising(true);
                await onRevise(section.id, feedbackText);
                setFeedbackText("");
                setIsRevising(false);
              }
            }}
          />
          <button
            type="button"
            onClick={async () => {
              if (!feedbackText.trim()) return;
              setIsRevising(true);
              await onRevise(section.id, feedbackText);
              setFeedbackText("");
              setIsRevising(false);
            }}
            disabled={isRevising || !feedbackText.trim()}
            className="btn-ghost text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isRevising ? "Revising..." : "Revise"}
          </button>
        </div>
      )}

      {section.content && (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isRevising}
              onClick={async () => {
                const target = Math.round(wordCount * 1.5);
                setIsRevising(true);
                await onRevise(section.id, "Make this section longer with more detail and description. Target around " + target + " words.");
                setIsRevising(false);
              }}
              className="text-xs px-2 py-1 rounded bg-deep-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Make Longer
            </button>
            <button
              type="button"
              disabled={isRevising}
              onClick={async () => {
                const target = Math.round(wordCount * 0.6);
                setIsRevising(true);
                await onRevise(section.id, "Make this section more concise while keeping the key points. Target around " + target + " words.");
                setIsRevising(false);
              }}
              className="text-xs px-2 py-1 rounded bg-deep-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Make Shorter
            </button>
            <button
              type="button"
              disabled={narrating}
              onClick={async () => { setNarrating(true); await onGenerateNarration(); setNarrating(false); }}
              className="text-xs px-2 py-1 rounded bg-indigo-700 text-indigo-200 hover:bg-indigo-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {narrating ? "Narrating..." : section.audioAssetId ? "Re-narrate" : "Generate Narration"}
            </button>
          </div>
          {narrationOutdated && (
            <div className="mb-1.5 px-2 py-1.5 rounded bg-amber-900 border border-amber-700 flex items-center justify-between">
              <span className="text-xs text-amber-300">
              {matchPercent !== null && !section.narrationVerified
                ? "Narration mismatch (" + matchPercent + "% match). Consider re-narrating."
                : "Content changed since narration was generated"}
            </span>
              <button
                type="button"
                onClick={handleVerifyNarration}
                disabled={verifying}
                className="text-xs px-2 py-0.5 rounded bg-amber-700 text-amber-200 hover:bg-amber-600 cursor-pointer disabled:opacity-50 transition-colors"
              >
                {verifying ? "Verifying..." : "Verify Match"}
              </button>
            </div>
          )}
          {section.narrationVerified && !narrationOutdated && section.audioAssetId && (
            <div className="mb-1.5 px-2 py-1 rounded bg-teal-900 border border-teal-700 text-xs text-teal-300">
              {"Narration verified" + (matchPercent !== null ? " (" + matchPercent + "% match)" : "")}
            </div>
          )}
          {section.audioAssetId && (
            <div className={audioPlaying ? "sticky bottom-0 z-10 bg-deep-800 rounded p-1.5 shadow-lg border border-deep-600" : ""}>
              <audio
                controls
                className="h-8 w-full"
                src={"/api/projects/" + projectId + "/audio/" + section.audioAssetId + "/stream"}
                onPlay={() => setAudioPlaying(true)}
                onPause={() => setAudioPlaying(false)}
                onEnded={() => setAudioPlaying(false)}
              />
            </div>
          )}
        </div>
      )}
      {section.audioAssetId && (
        <div className="mt-3 border-t border-deep-600/30 pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 uppercase tracking-wide">
              Scenes {sectionScenes.length > 0 && "(" + sectionScenes.length + ")"}
            </span>
            <button
              type="button"
              onClick={handleBuildScenes}
              disabled={buildingScenes}
              className="text-xs px-2 py-1 rounded bg-amber-700 text-amber-200 hover:bg-amber-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {buildingScenes ? "Building..." : sectionScenes.length > 0 ? "Rebuild Scenes" : "Build Scenes"}
            </button>
          </div>

          {sectionScenes.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 mb-2">
                {sectionScenes.some((s) => s.prompt && s.images.filter((i) => i.status === "complete").length === 0) && (
                  <button
                    type="button"
                    onClick={handleGenerateAllSectionImages}
                    disabled={generatingImages}
                    className="text-xs px-2 py-1 rounded bg-deep-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {generatingImages ? "Generating..." : "Generate All Images"}
                  </button>
                )}
              </div>
              {sectionScenes.map((scene) => (
                <SectionSceneCard key={scene.id} scene={scene} projectId={projectId} />
              ))}
            </div>
          )}
          {sectionScenes.length === 0 && section.audioAssetId && (
            <p className="text-xs text-slate-500 text-center py-2">
              Click &quot;Build Scenes&quot; to transcribe audio and create scenes
            </p>
          )}

          {sectionScenes.length > 0 && sectionScenes.some((s) => s.images.some((img) => img.status === "complete")) && (
            <div className="mt-3 border-t border-deep-600/30 pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500 uppercase tracking-wide">Render</span>
                <button
                  type="button"
                  onClick={handleRenderSection}
                  disabled={rendering}
                  className="text-xs px-2 py-1 rounded bg-teal-700 text-teal-200 hover:bg-teal-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {rendering ? "Rendering..." : section.videoPath ? "Re-render Section" : "Render Section"}
                </button>
              </div>

              {rendering && (
                <div className="mb-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>{renderPhase ?? "Processing..."}</span>
                    <span>{Math.round(renderProgress * 100) + "%"}</span>
                  </div>
                  <div className="w-full bg-deep-700 rounded-full h-1.5">
                    <div
                      className="bg-teal-500 h-1.5 rounded-full transition-all duration-700"
                      style={{ width: Math.round(renderProgress * 100) + "%" }}
                    />
                  </div>
                </div>
              )}

              {section.videoPath && !rendering && (
                <div>
                  <video
                    controls
                    className="w-full rounded mb-2"
                    src={"/api/projects/" + projectId + "/script/sections/" + section.id + "/video"}
                  />
                  <a
                    href={"/api/projects/" + projectId + "/script/sections/" + section.id + "/video"}
                    download
                    className="text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    Download MP4
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SectionSceneCard({
  scene,
  projectId,
}: {
  scene: SceneDTO;
  projectId: string;
}) {
  const router = useRouter();
  const [imgIndex, setImgIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [promptText, setPromptText] = useState(scene.prompt ?? "");
  const [negPromptText, setNegPromptText] = useState(scene.negativePrompt ?? "");
  const [generating, setGenerating] = useState(false);
  const [regeneratingPrompt, setRegeneratingPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("leonardo");

  const completeImages = scene.images
    .filter((img) => img.status === "complete")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const safeIdx = completeImages.length > 0 ? Math.min(imgIndex, completeImages.length - 1) : 0;
  const currentImage = completeImages[safeIdx];
  const hasPrompt = !!scene.prompt;
  const duration = scene.startMs != null && scene.endMs != null
    ? ((scene.endMs - scene.startMs) / 1000).toFixed(1) + "s"
    : "";

  async function handleGenerateImage() {
    setGenerating(true);
    try {
      const url = "/api/projects/" + projectId + "/scenes/" + scene.id + "/generate-image";
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ count: 1, provider: selectedProvider }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error ?? "Image generation failed (" + res.status + ")");
      }
      router.refresh();
    } catch { alert("Failed to generate image"); }
    finally { setGenerating(false); }
  }

  async function handleRegeneratePrompt() {
    setRegeneratingPrompt(true);
    try {
      const url = "/api/projects/" + projectId + "/scenes/" + scene.id + "/generate-prompt";
      await fetch(url, { method: "POST" });
      router.refresh();
    } catch { alert("Failed"); }
    finally { setRegeneratingPrompt(false); }
  }

  async function handleSavePrompt() {
    setSaving(true);
    try {
      const url = "/api/projects/" + projectId + "/scenes/" + scene.id;
      await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: promptText, negativePrompt: negPromptText }) });
      setEditingPrompt(false);
      router.refresh();
    } catch { alert("Failed"); }
    finally { setSaving(false); }
  }

  return (
    <div className="bg-deep-900/50 rounded-lg border border-deep-600/20 overflow-hidden">
      {completeImages.length > 0 && (
        <div className="relative group">
          <img
            src={"/api/projects/" + projectId + "/images/" + currentImage.id}
            alt={scene.title}
            className="w-full h-auto"
          />
          {completeImages.length > 1 && (
            <>
              <button type="button"
                onClick={() => setImgIndex((safeIdx - 1 + completeImages.length) % completeImages.length)}
                className="absolute left-1 top-1/2 -translate-y-1/2 p-1 rounded bg-deep-900 bg-opacity-70 text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              </button>
              <button type="button"
                onClick={() => setImgIndex((safeIdx + 1) % completeImages.length)}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded bg-deep-900 bg-opacity-70 text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
              </button>
              <div className="absolute top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-deep-900 bg-opacity-70 text-xs text-slate-300">
                {safeIdx + 1} of {completeImages.length}
              </div>
            </>
          )}
          <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button type="button" onClick={handleGenerateImage} disabled={generating}
              className="px-2 py-1 rounded bg-deep-900 bg-opacity-70 text-xs text-white hover:text-amber-300 cursor-pointer disabled:opacity-50">
              {generating ? "..." : "Regenerate"}
            </button>
          </div>
        </div>
      )}

      <div className="p-2.5">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500">{scene.order + 1}.</span>
            <span className="text-xs text-slate-200 font-medium">{scene.title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-600">{scene.sceneStatus}</span>
            <span className="text-xs text-slate-500">{duration}</span>
          </div>
        </div>

        {(scene.shotType || scene.scenePurpose || scene.importanceScore) && (
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            {scene.scenePurpose && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-indigo-900 text-indigo-300">{scene.scenePurpose}</span>
            )}
            {scene.shotType && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-amber-900 text-amber-300">{scene.shotType}</span>
            )}
            {scene.importanceScore && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-deep-700 text-slate-300">{"importance: " + scene.importanceScore + "/10"}</span>
            )}
            {scene.cameraMotion && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-deep-700 text-slate-400">{scene.cameraMotion}</span>
            )}
            {scene.emotionalTone && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-deep-700 text-slate-400">{scene.emotionalTone}</span>
            )}
          </div>
        )}

        <p className={"text-xs text-slate-400 mb-2" + (expanded ? "" : " line-clamp-2")}>{scene.narration}</p>
        {scene.narration.length > 120 && (
          <button type="button" onClick={() => setExpanded(!expanded)}
            className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer mb-2">
            {expanded ? "Less" : "More"}
          </button>
        )}

        {hasPrompt && !editingPrompt && (
          <div className="bg-deep-800/50 rounded p-2 border border-deep-700/30 mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-600 uppercase tracking-wide">Prompt</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleRegeneratePrompt} disabled={regeneratingPrompt}
                  className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer disabled:opacity-50">
                  {regeneratingPrompt ? "..." : "Regenerate"}
                </button>
                <button type="button" onClick={() => setEditingPrompt(true)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">Edit</button>
              </div>
            </div>
            <p className="text-xs text-slate-500 line-clamp-2">{scene.prompt}</p>
          </div>
        )}

        {editingPrompt && (
          <div className="bg-deep-800/50 rounded p-2 border border-indigo-600/30 mb-2 space-y-2">
            <div>
              <label className="text-xs text-slate-500">Prompt</label>
              <textarea value={promptText} onChange={(e) => setPromptText(e.target.value)} rows={3} className="input w-full text-xs resize-y mt-0.5" />
            </div>
            <div>
              <label className="text-xs text-slate-500">Negative</label>
              <textarea value={negPromptText} onChange={(e) => setNegPromptText(e.target.value)} rows={2} className="input w-full text-xs resize-y mt-0.5" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleSavePrompt} disabled={saving}
                className="text-xs px-2 py-1 rounded bg-indigo-700 text-indigo-200 cursor-pointer disabled:opacity-50">
                {saving ? "Saving..." : "Save"}</button>
              <button type="button" onClick={() => { setEditingPrompt(false); setPromptText(scene.prompt ?? ""); setNegPromptText(scene.negativePrompt ?? ""); }}
                className="text-xs px-2 py-1 rounded bg-deep-700 text-slate-300 cursor-pointer">Cancel</button>
            </div>
          </div>
        )}

        {hasPrompt && (
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs text-slate-600">Provider:</span>
            <button type="button"
              onClick={() => setSelectedProvider("leonardo")}
              className={"text-xs px-2 py-0.5 rounded cursor-pointer transition-colors " + (selectedProvider === "leonardo" ? "bg-indigo-700 text-indigo-200" : "bg-deep-700 text-slate-400 hover:text-slate-300")}>
              Leonardo
            </button>
            <button type="button"
              onClick={() => setSelectedProvider("nanobanana")}
              className={"text-xs px-2 py-0.5 rounded cursor-pointer transition-colors " + (selectedProvider === "nanobanana" ? "bg-amber-700 text-amber-200" : "bg-deep-700 text-slate-400 hover:text-slate-300")}>
              NanoBanana 2
            </button>
          </div>
        )}

        {hasPrompt && completeImages.length === 0 && (
          <button type="button" onClick={handleGenerateImage} disabled={generating}
            className="text-xs px-2 py-1 rounded bg-indigo-700 text-indigo-200 hover:bg-indigo-600 cursor-pointer disabled:opacity-50 transition-colors">
            {generating ? "Generating..." : "Generate Image"}
          </button>
        )}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
