"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/components/providers/app-state-provider";

export default function AppEntryRedirectPage() {
  const router = useRouter();
  const { authLoading, authUser } = useAppState();

  React.useEffect(() => {
    if (authLoading) return;
    router.replace(authUser ? "/" : "/login");
  }, [authLoading, authUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary text-xs text-text-secondary">
      Opening THOMU Life OS workspace...
    </div>
  );
}
