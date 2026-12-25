"use client";

import * as React from "react";
import Link from "next/link";
import { LogIn, LogOut, Plug, Settings, ShieldCheck, User, Users } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";

export function UserMenu() {
  const { activeWorkspace, authUser, signOut } = useAppState();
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
        <span className="hidden xl:inline">
          {authUser ? authUser.full_name : "Sign In"}
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-border-subtle bg-bg-card p-2 shadow-2xl"
        >
          <div className="border-b border-border-subtle px-2.5 py-2">
            {authUser ? (
              <>
                <p className="truncate text-xs font-semibold text-text-primary">
                  {authUser.full_name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-text-secondary">
                  {authUser.email} •{" "}
                  {activeWorkspace === "personal" ? "Personal" : "Business"}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-text-primary">
                  Guest Preview
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  Sign in to persist records to the database.
                </p>
              </>
            )}
          </div>

          <div className="mt-1.5 space-y-0.5">
            {!authUser ? (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-accent-cyan transition hover:bg-bg-elevated"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Register
              </Link>
            ) : null}
            {authUser ? (
              <Link
                href="/profiles"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-accent-cyan transition hover:bg-bg-elevated"
              >
                <Users className="h-3.5 w-3.5" />
                Switch / Manage Profiles
              </Link>
            ) : null}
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
            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void signOut();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-status-danger transition hover:bg-status-danger/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
