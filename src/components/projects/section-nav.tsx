"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { ScriptSectionDTO, SceneDTO } from "@/types";

interface SectionNavProps {
  sections: ScriptSectionDTO[];
  scenes: SceneDTO[];
}

function getSectionStatus(section: ScriptSectionDTO, sectionScenes: SceneDTO[]) {
  let steps = 0;
  const hasOutline = !!section.title;
  const hasContent = !!section.content && section.content.trim().length > 0;
  const hasNarration = !!section.audioAssetId;
  const hasScenes = section.sceneCount > 0;
  const hasAllImages = hasScenes && sectionScenes.length > 0 && sectionScenes.every(
    (s) => s.images && s.images.some((img) => img.status === "complete")
  );

  if (hasOutline) steps++;
  if (hasContent) steps++;
  if (hasNarration) steps++;
  if (hasScenes) steps++;
  if (hasAllImages) steps++;

  return { steps, hasOutline, hasContent, hasNarration, hasScenes, hasAllImages };
}

function getTrafficColor(steps: number): string {
  if (steps >= 5) return "bg-green-500";
  if (steps >= 3) return "bg-amber-500";
  return "bg-red-500";
}

function getStepLabel(status: ReturnType<typeof getSectionStatus>): string {
  if (status.hasAllImages) return "Ready";
  if (status.hasScenes) return "Images";
  if (status.hasNarration) return "Scenes";
  if (status.hasContent) return "Narrate";
  if (status.hasOutline) return "Content";
  return "Outline";
}

export function SectionNav({ sections, scenes }: SectionNavProps) {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const el = document.getElementById("sidebar-section-nav");
    setContainer(el);
  }, []);

  if (sections.length === 0 || !container) return null;

  function scrollToSection(order: number) {
    const el = document.getElementById("section-" + order);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return createPortal(
    <div className="p-4 overflow-y-auto max-h-[60vh]">
      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Sections</p>
      <div className="space-y-0.5">
        {sections.map((s) => {
          const sectionScenes = scenes.filter((sc) => sc.scriptSectionId === s.id);
          const status = getSectionStatus(s, sectionScenes);
          const color = getTrafficColor(status.steps);
          const nextStep = getStepLabel(status);

          return (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollToSection(s.order)}
              className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:bg-deep-700 hover:text-slate-200 cursor-pointer transition-colors flex items-center gap-2"
            >
              <span className={"inline-block w-2 h-2 rounded-full flex-shrink-0 " + color} />
              <span className="truncate flex-1">
                <span className="text-slate-600 mr-1">{s.order + 1}.</span>
                {s.title}
              </span>
              {status.steps < 5 && (
                <span className="text-slate-600 text-xs flex-shrink-0">{nextStep}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>,
    container
  );
}
