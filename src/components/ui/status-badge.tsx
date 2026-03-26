import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/types";

const STATUS_STYLES: Record<ProjectStatus, string> = {
  draft: "bg-deep-600 text-slate-300",
  scripting: "bg-indigo-600 text-slate-50",
  generating: "bg-amber-600 text-slate-50",
  rendering: "bg-purple-600 text-slate-50",
  complete: "bg-teal-600 text-slate-50",
  error: "bg-red-600 text-slate-50",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
        STATUS_STYLES[status] ?? "bg-deep-600 text-slate-300"
      )}
    >
      {status}
    </span>
  );
}
