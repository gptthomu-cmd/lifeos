"use client";

import { FolderKanban, Plus } from "lucide-react";
import {
  useAppState,
  type PrototypeProject,
} from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";

export function ProjectCard({ project }: { project: PrototypeProject }) {
  const priorityTone =
    project.priority === "high"
      ? "danger"
      : project.priority === "medium"
      ? "warning"
      : "default";

  return (
    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-text-primary">{project.name}</p>
        <div className="flex items-center gap-1.5">
          <Badge tone="cyan">{project.status}</Badge>
          <Badge tone={priorityTone}>{project.priority}</Badge>
        </div>
      </div>
      <p className="mt-1 line-clamp-2 text-[11px] text-text-secondary">
        {project.description}
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <ProgressBar value={project.progress} tone="cyan" label={project.name} />
        <span className="shrink-0 text-[11px] tabular-nums text-text-secondary">
          {project.progress}% • Due {project.dueDate}
        </span>
      </div>
    </div>
  );
}

export function ProjectsPanel() {
  const { projects, openQuickCreate } = useAppState();

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="Active Projects"
            subtitle="Status, priority & delivery timeline"
            icon={FolderKanban}
            href="/projects"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("project")}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Project
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent>
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No active projects yet"
            description="Create a prototype project in the active workspace to inspect project progress cards."
            actionLabel="Create Project"
            onAction={() => openQuickCreate("project")}
          />
        ) : (
          <div className="space-y-2.5">
            {projects.slice(0, 3).map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
