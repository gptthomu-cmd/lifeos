"use client";

import * as React from "react";
import {
  CalendarPlus,
  CheckSquare,
  ChevronDown,
  FileText,
  FolderPlus,
  Lightbulb,
  Plus,
  ReceiptIndianRupee,
  Target,
} from "lucide-react";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";

const QUICK_CREATE_OPTIONS: {
  kind: QuickCreateKind;
  label: string;
  icon: typeof Plus;
}[] = [
  { kind: "task", label: "Add Task", icon: CheckSquare },
  { kind: "project", label: "Add Project", icon: FolderPlus },
  { kind: "goal", label: "Add Goal", icon: Target },
  { kind: "note", label: "Add Note", icon: FileText },
  { kind: "transaction", label: "Add Transaction (₹)", icon: ReceiptIndianRupee },
  { kind: "event", label: "Create Event", icon: CalendarPlus },
  { kind: "idea", label: "Capture Idea", icon: Lightbulb },
];

export function QuickActionMenu() {
  const { openQuickCreate } = useAppState();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-9 items-center gap-1.5 rounded-lg border border-accent-cyan/45 bg-accent-cyan px-2.5 text-xs font-semibold text-bg-primary transition hover:bg-accent-cyan/90"
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Quick Create</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-80" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-border-subtle bg-bg-card p-1.5 shadow-2xl"
        >
          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Stage 2 Prototype Create
          </p>
          {QUICK_CREATE_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.kind}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  openQuickCreate(option.kind);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-text-primary transition hover:bg-bg-elevated hover:text-accent-cyan"
              >
                <Icon className="h-3.5 w-3.5 text-accent-cyan" />
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
