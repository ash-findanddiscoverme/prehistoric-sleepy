import { notFound } from "next/navigation";
import { getProject } from "@/lib/db/projects";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { AudioUpload } from "@/components/projects/audio-upload";
import { AudioList } from "@/components/projects/audio-list";
import { ScriptPanel } from "@/components/projects/script-panel";
import { RenderPanel } from "@/components/projects/render-panel";
import { formatDate, formatDuration, capitalize, pipelineProgress, STATUS_LABELS } from "@/lib/utils";

import { SectionNav } from "@/components/projects/section-nav";

const THEME_LABELS: Record<string, string> = {
  "deep-ocean": "Deep Ocean",
  "volcanic-hellscape": "Volcanic Hellscape",
  "lush-jungle": "Lush Jungle",
  "ice-age-tundra": "Ice Age Tundra",
  "ancient-desert": "Ancient Desert",
  "primordial-swamp": "Primordial Swamp",
  "meteor-impact": "Meteor Impact",
  "continental-drift": "Continental Drift",
  custom: "Custom",
};

const STYLE_LABELS: Record<string, string> = {
  photorealistic: "Photorealistic",
  "watercolor-illustration": "Watercolor Illustration",
  "oil-painting": "Oil Painting",
  "digital-art": "Digital Art",
  "scientific-diagram": "Scientific Diagram",
  "cinematic-4k": "Cinematic 4K",
  custom: "Custom",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const progress = pipelineProgress(project.status);

  return (
    <div>
      <SectionNav sections={project.scriptSections} scenes={project.scenes} />
      <PageHeader
        title={project.title}
        description={`$ era · ${capitalize(project.tone)} tone`}
        action={<StatusBadge status={project.status} />}
      />

      {/* Status note (shown on error) */}
      {project.statusNote && (
        <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {project.statusNote}
        </div>
      )}

      {/* Pipeline progress bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
          <span>{STATUS_LABELS[project.status]}</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="w-full bg-deep-700 rounded-full h-2">
          <div
            className="bg-amber-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      {/* Project meta */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <MetaCard label="Status" value={STATUS_LABELS[project.status]} />
        <MetaCard label="Scenes" value={String(project.scenes.length)} />
        <MetaCard label="Duration" value={formatDuration(project.durationMs)} />
        <MetaCard label="Created" value={formatDate(project.createdAt)} />
      </div>

      {/* Theme & style presets */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-deep-800 rounded-lg border border-deep-600/50 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Theme</p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {THEME_LABELS[project.themePreset] ?? project.themePreset}
          </p>
        </div>
        <div className="bg-deep-800 rounded-lg border border-deep-600/50 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Style</p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {STYLE_LABELS[project.stylePreset] ?? project.stylePreset}
          </p>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <section className="mb-8">
          <h2 className="section-heading mb-2">
            Description
          </h2>
          <p className="text-sm text-slate-300 bg-deep-800 rounded-lg border border-deep-600/50 p-4">
            {project.description}
          </p>
        </section>
      )}

      <ScriptPanel
        projectId={project.id}
        topic={project.topic}
        targetDurationMin={project.targetDurationMin}
        scriptStatus={project.scriptStatus}
        scriptSections={project.scriptSections}
        voiceId={project.voiceId}
        voiceSpeed={project.voiceSpeed}
        audioAssets={project.audioAssets}
        scenes={project.scenes}
      />

      {/* Audio section — upload + list */}
      <section className="mb-8">
        <h2 className="section-heading mb-3">
          Audio Assets
          {project.audioAssets.length > 0 && (
            <span className="ml-2 text-slate-400 font-normal">
              ({project.audioAssets.length})
            </span>
          )}
        </h2>
        <div className="space-y-4">
          <AudioUpload projectId={project.id} />
          <AudioList projectId={project.id} assets={project.audioAssets} />
        </div>
      </section>


      {/* Rendering — trigger renders and track progress */}
      <RenderPanel
        projectId={project.id}
        scenes={project.scenes}
        renderJobs={project.renderJobs}
        audioDurationMs={project.audioAssets.find((a) => a.type === "narration")?.durationMs ?? undefined}
      />
    </div>
  );
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-deep-800 rounded-lg border border-deep-600/50 p-4">
      <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-100 capitalize">
        {value}
      </p>
    </div>
  );
}
