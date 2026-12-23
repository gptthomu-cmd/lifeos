"use client";

import * as React from "react";
import { FolderKanban, Plus } from "lucide-react";
import { projectsApi, type ApiProject } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { ProjectCard } from "@/components/dashboard/projects-panel";

export default function ProjectsPage() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    dataVersion,
    projects: guestProjects,
    openQuickCreate,
  } = useAppState();
  const [dbProjects, setDbProjects] = React.useState<ApiProject[]>([]);
  const [loading, setLoading] = React.useState(false);

  const loadProjects = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setDbProjects(await projectsApi.list(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void loadProjects();
  }, [loadProjects, dataVersion]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`Project portfolio for your ${activeWorkspace} workspace with automatic task-based progress tracking.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
        actions={
          <Button variant="primary" size="sm" onClick={() => openQuickCreate("project")}>
            <Plus className="h-3.5 w-3.5" />
            New Project
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-2 text-[11px] text-text-secondary">
        <span className="mr-1 font-semibold uppercase tracking-wider text-text-muted">
          Workflow:
        </span>
        {["IDEA", "SCOPE", "BUILD", "TEST", "VALIDATE", "SHIP", "IMPROVE"].map(
          (step, idx) => (
            <React.Fragment key={step}>
              <span className="rounded bg-bg-card px-2 py-0.5 font-medium text-accent-cyan">
                {step}
              </span>
              {idx < 6 && <span className="text-text-muted">→</span>}
            </React.Fragment>
          )
        )}
      </div>

      {authUser ? (
        loading && dbProjects.length === 0 ? (
          <LoadingState message="Loading projects..." />
        ) : dbProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects in this workspace"
            description="Create a project and link tasks to track real completion progress."
            actionLabel="Create Project"
            onAction={() => openQuickCreate("project")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {dbProjects.map((project) => (
              <Card key={project.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text-primary">
                      {project.title}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Badge tone="cyan">{project.status}</Badge>
                      <Badge tone="default">{project.priority}</Badge>
                    </div>
                  </div>
                  {project.description ? (
                    <p className="text-xs text-text-secondary">{project.description}</p>
                  ) : null}
                  <div className="flex items-center gap-3">
                    <ProgressBar value={project.progress} tone="cyan" label={project.title} />
                    <span className="text-xs tabular-nums text-text-secondary">
                      {project.progress}% ({project.completed_tasks}/{project.total_tasks})
                    </span>
                  </div>
                  {project.deadline ? (
                    <p className="text-[11px] text-text-muted">
                      Deadline: {project.deadline}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : guestProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects in this workspace"
          description="Sign in to persist projects, or create a session preview project."
          actionLabel="Create Project"
          onAction={() => openQuickCreate("project")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {guestProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
