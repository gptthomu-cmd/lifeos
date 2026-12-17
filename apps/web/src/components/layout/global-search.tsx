"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Search } from "lucide-react";
import { ALL_NAV_ITEMS } from "@/config/navigation";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const QUICK_SEARCH_ACTIONS: { label: string; kind: QuickCreateKind }[] = [
  { label: "Quick Action: Add Task", kind: "task" },
  { label: "Quick Action: Add Project", kind: "project" },
  { label: "Quick Action: Add Goal", kind: "goal" },
  { label: "Quick Action: Add Note", kind: "note" },
  { label: "Quick Action: Record Transaction (₹)", kind: "transaction" },
];

export function GlobalSearch() {
  const router = useRouter();
  const {
    searchOpen,
    setSearchOpen,
    openQuickCreate,
    tasks,
    projects,
    goals,
    notes,
    activeWorkspace,
  } = useAppState();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!searchOpen) {
      setQuery("");
    }
  }, [searchOpen]);

  const normalized = query.trim().toLowerCase();

  const matchingNav = ALL_NAV_ITEMS.filter(
    (item) =>
      !normalized ||
      item.label.toLowerCase().includes(normalized) ||
      item.group.toLowerCase().includes(normalized) ||
      item.description.toLowerCase().includes(normalized)
  ).slice(0, 8);

  const matchingActions = QUICK_SEARCH_ACTIONS.filter(
    (action) => !normalized || action.label.toLowerCase().includes(normalized)
  );

  const matchingSessionItems = [
    ...tasks.map((t) => ({ id: t.id, title: t.title, type: "Task", href: "/tasks" })),
    ...projects.map((p) => ({
      id: p.id,
      title: p.name,
      type: "Project",
      href: "/projects",
    })),
    ...goals.map((g) => ({ id: g.id, title: g.title, type: "Goal", href: "/goals" })),
    ...notes.map((n) => ({ id: n.id, title: n.title, type: "Note", href: "/notes" })),
  ]
    .filter((item) => !normalized || item.title.toLowerCase().includes(normalized))
    .slice(0, 6);

  return (
    <Dialog
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title="Global Command & Search"
      description={`Searching ${activeWorkspace} workspace routes, quick actions, and current session items (full database search arrives in Stage 3).`}
      maxWidthClass="max-w-xl"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search pages, modules, quick actions, or session items..."
          className="pl-9"
          aria-label="Search THOMU Life OS"
        />
      </div>

      <div className="mt-4 space-y-4">
        {matchingSessionItems.length > 0 ? (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Current Session ({activeWorkspace})
            </p>
            <ul className="space-y-1">
              {matchingSessionItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(item.href);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-left text-xs hover:border-accent-cyan/40"
                  >
                    <span className="font-medium text-text-primary">{item.title}</span>
                    <Badge tone="cyan">{item.type}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Navigation &amp; Modules
          </p>
          {matchingNav.length === 0 ? (
            <p className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-3 text-xs text-text-secondary">
              No matching navigation pages found.
            </p>
          ) : (
            <ul className="space-y-1">
              {matchingNav.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(item.href);
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-transparent bg-bg-secondary px-3 py-2 text-left text-xs transition hover:border-accent-cyan/35 hover:bg-bg-elevated"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5 text-accent-cyan" />
                        <span className="font-medium text-text-primary">
                          {item.label}
                        </span>
                        <span className="text-text-muted">• {item.group}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {matchingActions.length > 0 ? (
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Quick Actions
            </p>
            <div className="flex flex-wrap gap-2">
              {matchingActions.map((action) => (
                <button
                  key={action.kind}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    openQuickCreate(action.kind);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-2.5 py-1.5 text-xs text-text-primary transition hover:border-accent-cyan/40 hover:text-accent-cyan"
                >
                  <Plus className="h-3 w-3" />
                  {action.label.replace("Quick Action: ", "")}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
