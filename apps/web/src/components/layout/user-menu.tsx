"use client";

import * as React from "react";
import Link from "next/link";
import { Plug, Settings, ShieldCheck, User } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";

export function UserMenu() {
  const { activeWorkspace } = useAppState();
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
        aria-label="Open user profile menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-lg border border-border-subtle bg-bg-card px-2 text-xs font-medium text-text-primary transition hover:border-accent-cyan/40"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-cyan/15 text-accent-cyan">
          <User className="h-3.5 w-3.5" />
        </span>
        <span className="hidden xl:inline">Thomu</span>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-border-subtle bg-bg-card p-2 shadow-2xl"
        >
          <div className="border-b border-border-subtle px-2.5 py-2">
            <p className="text-xs font-semibold text-text-primary">
              Thomu (Local Preview)
            </p>
            <p className="mt-0.5 text-[11px] text-text-secondary">
              {activeWorkspace === "personal" ? "Personal" : "Business"} Workspace •
              Auth in Stage 3
            </p>
          </div>

          <div className="mt-1.5 space-y-0.5">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </Link>
            <Link
              href="/security"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Security Centre
            </Link>
            <Link
              href="/integrations"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-text-secondary transition hover:bg-bg-elevated hover:text-text-primary"
            >
              <Plug className="h-3.5 w-3.5" />
              Integrations &amp; API Health
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
