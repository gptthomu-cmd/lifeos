"use client";

import * as React from "react";
import { Briefcase, Check, ChevronDown, Lock, User } from "lucide-react";
import { useAppState, type WorkspaceId } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

const WORKSPACES: {
  id: WorkspaceId;
  label: string;
  subtitle: string;
  icon: typeof User;
}[] = [
  {
    id: "personal",
    label: "Personal Workspace",
    subtitle: "Life, habits, personal finance (₹)",
    icon: User,
  },
  {
    id: "business",
    label: "Business Workspace",
    subtitle: "Ventures, operations, business ledger",
    icon: Briefcase,
  },
];

export function WorkspaceSwitcher() {
  const { activeWorkspace, setActiveWorkspace } = useAppState();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const current =
    WORKSPACES.find((w) => w.id === activeWorkspace) ?? WORKSPACES[0];
  const CurrentIcon = current.icon;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-9 items-center gap-2 rounded-lg border border-border-subtle bg-bg-card px-2.5 text-xs font-medium text-text-primary transition hover:border-accent-cyan/40"
      >
        <CurrentIcon
          className={cn(
            "h-3.5 w-3.5",
            activeWorkspace === "personal" ? "text-accent-cyan" : "text-accent-gold"
          )}
        />
        <span className="hidden sm:inline">
          {activeWorkspace === "personal" ? "Personal" : "Business"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-text-secondary" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-border-subtle bg-bg-card p-2 shadow-2xl"
        >
          <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Active Workspace
          </p>

          <div className="space-y-1">
            {WORKSPACES.map((ws) => {
              const Icon = ws.icon;
              const selected = ws.id === activeWorkspace;
              return (
                <button
                  key={ws.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setActiveWorkspace(ws.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition",
                    selected
                      ? "border border-accent-cyan/35 bg-accent-cyan/10"
                      : "border border-transparent hover:bg-bg-elevated"
                  )}
                >
                  <Icon
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      ws.id === "personal" ? "text-accent-cyan" : "text-accent-gold"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-text-primary">
                      {ws.label}
                    </p>
                    <p className="text-[11px] text-text-secondary">{ws.subtitle}</p>
                  </div>
                  {selected ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-2 border-t border-border-subtle pt-2">
            <div className="flex items-start gap-2 rounded-lg bg-bg-secondary px-2.5 py-2 text-[11px] text-text-secondary">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-teal" />
              <span>
                Stage 2 UI isolation keeps Personal &amp; Business views separate.
                PostgreSQL authorization arrives in Stage 3.
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
