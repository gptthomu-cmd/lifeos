"use client";

import * as React from "react";
import { Plus, Shield } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { getTimeGreeting } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function DashboardGreeting() {
  const { activeWorkspace, openQuickCreate, tasks, projects } = useAppState();
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
  }, []);

  const greeting = now ? getTimeGreeting(now) : "Welcome";
  const formattedDate = now
    ? new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now)
    : "Loading local date...";

  const pendingTasks = tasks.filter((t) => !t.completed).length;

  return (
    <section className="rounded-xl border border-border-subtle bg-bg-secondary p-5 shadow-panel sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={activeWorkspace === "personal" ? "cyan" : "gold"}>
              <Shield className="h-3 w-3" />
              {activeWorkspace === "personal"
                ? "Personal Workspace"
                : "Business Workspace"}
            </Badge>
            <span className="text-xs text-text-secondary">{formattedDate}</span>
          </div>

          <h1 className="mt-3 text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
            {greeting}. Welcome back.
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {pendingTasks > 0 || projects.length > 0
              ? `${pendingTasks} pending task${pendingTasks === 1 ? "" : "s"} and ${projects.length} active project${projects.length === 1 ? "" : "s"} in your current ${activeWorkspace} session.`
              : `Your ${activeWorkspace} command centre is ready. Use Quick Create to prototype items or inspect Stage 2 modules.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="md" onClick={() => openQuickCreate("task")}>
            <Plus className="h-4 w-4" />
            Quick Create Task
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={() => openQuickCreate("note")}
          >
            Capture Note
          </Button>
        </div>
      </div>
    </section>
  );
}
