"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Check, CheckCircle2, Info, Server } from "lucide-react";
import { notificationsApi, type ApiNotification } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

export function NotificationMenu() {
  const { backend, authUser, activeWorkspaceId, dataVersion } = useAppState();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<ApiNotification[]>([]);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!authUser || !activeWorkspaceId) {
      setItems([]);
      return;
    }
    void notificationsApi
      .list(activeWorkspaceId)
      .then(setItems)
      .catch(() => setItems([]));
  }, [authUser, activeWorkspaceId, dataVersion]);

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

  const unreadCount = items.filter((n) => !n.is_read).length;

  const markRead = async (id: string) => {
    if (!activeWorkspaceId) return;
    try {
      const updated = await notificationsApi.markRead(activeWorkspaceId, id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch {
      // ignore
    }
  };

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
            unreadCount > 0
              ? "bg-accent-cyan"
              : backend.status === "connected"
              ? "bg-accent-teal"
              : "bg-status-warning"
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
              Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ""}
            </p>
            <span className="text-[11px] text-text-muted">In-App</span>
          </div>

          <ul className="mt-2.5 max-h-72 space-y-2 overflow-y-auto">
            <li className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-secondary p-2.5">
              {backend.status === "connected" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" />
              ) : (
                <Server className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
              )}
              <div className="text-xs">
                <p className="font-medium text-text-primary">
                  Backend:{" "}
                  {backend.status === "connected"
                    ? "Healthy"
                    : backend.status === "checking"
                    ? "Checking..."
                    : "Unreachable"}
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  {backend.payload?.database ?? backend.error ?? "Verifying API"}
                </p>
              </div>
            </li>

            {items.length === 0 ? (
              <li className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-secondary p-2.5 text-xs text-text-secondary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan" />
                <span>
                  {authUser
                    ? "No overdue tasks or upcoming deadline alerts."
                    : "Sign in to receive workspace deadline and schedule notifications."}
                </span>
              </li>
            ) : (
              items.slice(0, 8).map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    "rounded-lg border p-2.5 text-xs",
                    n.is_read
                      ? "border-border-subtle bg-bg-secondary text-text-muted"
                      : "border-accent-cyan/30 bg-bg-secondary text-text-primary"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{n.title}</p>
                    {!n.is_read ? (
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        aria-label="Mark notification read"
                        className="text-accent-cyan hover:text-accent-teal"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-secondary">
                    {n.message}
                  </p>
                </li>
              ))
            )}
          </ul>

          <div className="mt-3 border-t border-border-subtle pt-2 text-right">
            <Link
              href="/integrations"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-accent-cyan hover:underline"
            >
              System Integrations →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
