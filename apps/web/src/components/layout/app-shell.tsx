"use client";

import * as React from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { GlobalSearch } from "@/components/layout/global-search";
import { QuickCreateModal } from "@/components/dashboard/quick-create-modal";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-bg-primary text-text-primary">
      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <GlobalSearch />
      <QuickCreateModal />
    </div>
  );
}
