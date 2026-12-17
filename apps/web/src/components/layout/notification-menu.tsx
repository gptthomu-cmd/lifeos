"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Info, Server } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

export function NotificationMenu() {
  const { backend, activeWorkspace } = useAppState();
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
        aria-label="Open notifications"
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary"
      >
        <Bell className="h-4 w-4" />
        <span
          className={cn(
            "absolute right-2 top-2 h-1.5 w-1.5 rounded-full",
            backend.status === "connected" ? "bg-accent-teal" : "bg-status-warning"
          )}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-xl border border-border-subtle bg-bg-card p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-2">
            <p className="text-xs font-semibold text-text-primary">
              System Notifications
            </p>
            <span className="text-[11px] text-text-muted">Live UI Status</span>
          </div>

          <ul className="mt-2.5 space-y-2">
            <li className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-secondary p-2.5">
              {backend.status === "connected" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" />
              ) : (
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
              )}
              <div className="text-xs">
                <p className="font-medium text-text-primary">
                  FastAPI Backend:{" "}
                  {backend.status === "connected"
                    ? "Healthy"
                    : backend.status === "checking"
                    ? "Checking..."
                    : "Unreachable"}
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  {backend.payload
                    ? `${backend.payload.service} (${backend.payload.version})`
                    : backend.error ?? "Verifying Stage 1 API endpoint"}
                </p>
              </div>
            </li>

            <li className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-secondary p-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" />
              <div className="text-xs">
                <p className="font-medium text-text-primary">
                  Active Scope:{" "}
                  {activeWorkspace === "personal" ? "Personal" : "Business"}
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  Stage 2 uses session-only prototype state. Persistent database
                  notifications arrive in Stage 3.
                </p>
              </div>
            </li>
          </ul>

          <div className="mt-3 border-t border-border-subtle pt-2 text-right">
            <Link
              href="/integrations"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-accent-cyan hover:underline"
            >
              View System Integrations →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
