"use client";

import { FolderKanban, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectCard } from "@/components/dashboard/projects-panel";

export default function ProjectsPage() {
  const { projects, openQuickCreate, activeWorkspace } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`Project portfolio and milestones for your ${activeWorkspace} workspace.`}
        maturity="prototype"
        targetStage="Stage 4"
        actions={
          <Button variant="primary" size="sm" onClick={() => openQuickCreate("project")}>
            <Plus className="h-3.5 w-3.5" />
            New Project
          </Button>
        }
      />

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects in this workspace"
          description="Create a prototype project to preview status badges, priorities, and progress bars."
          actionLabel="Create Project"
          onAction={() => openQuickCreate("project")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
