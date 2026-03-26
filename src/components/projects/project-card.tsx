import Link from "next/link";
import type { ProjectSummary } from "@/types";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="card-interactive"
    >
      <div className="flex items-start justify-between">
        <h3 className="font-semibold font-serif text-slate-50">{project.title}</h3>
        <StatusBadge status={project.status} />
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1">
          Era: <strong className="text-slate-300"></strong>
        </span>
        <span>{project.sceneCount} scenes</span>
        <span>{project.imageCount} images</span>
        <span>{formatDate(project.createdAt)}</span>
      </div>
    </Link>
  );
}
