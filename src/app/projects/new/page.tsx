import { PageHeader } from "@/components/ui/page-header";
import { CreateProjectForm } from "@/components/projects/create-project-form";

export default function NewProjectPage() {
  return (
    <div>
      <PageHeader
        title="Create New Project"
        description="Set up a new video project"
      />
      <CreateProjectForm />
    </div>
  );
}
