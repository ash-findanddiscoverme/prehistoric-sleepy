import Link from "next/link";
import { listProjects } from "@/lib/db/projects";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectCard } from "@/components/projects/project-card";

export default async function DashboardPage() {
  const projects = await listProjects();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your video projects"
        action={
          <Link
            href="/projects/new"
            className="btn-primary cursor-pointer"
          >
            New Project
          </Link>
        }
      />

      {projects.length === 0 ? (
        <div className="text-center py-16 card">
          <p className="text-slate-400 text-sm">No projects yet.</p>
          <Link
            href="/projects/new"
            className="btn-primary cursor-pointer inline-flex items-center mt-4"
          >
            Create your first project
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
