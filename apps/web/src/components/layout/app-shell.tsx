"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { GlobalSearch } from "@/components/layout/global-search";
import { QuickCreateModal } from "@/components/dashboard/quick-create-modal";
import { useAppState } from "@/components/providers/app-state-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { authLoading, authUser } = useAppState();
  const isAuthRoute = pathname === "/login" || pathname === "/register";

  return (
    <div className="flex min-h-screen w-full bg-bg-primary text-text-primary">
      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {!authLoading && !authUser && !isAuthRoute ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-cyan/30 bg-bg-secondary px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-text-secondary">
                <Lock className="h-3.5 w-3.5 text-accent-cyan" />
                <span>
                  You are viewing the local UI preview. Sign in or create an account
                  to save records to the database.
                </span>
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-md border border-border-subtle bg-bg-card px-2.5 py-1 font-medium text-text-primary hover:border-accent-cyan/40"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-accent-cyan px-2.5 py-1 font-semibold text-bg-primary hover:bg-accent-cyan/90"
                >
                  Create Account
                </Link>
              </div>
            </div>
          ) : null}

          {children}
        </main>
      </div>

      <GlobalSearch />
      <QuickCreateModal />
    </div>
  );
}
