"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { AuthResponse } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { applyAuthSession } = useAppState();
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const errDesc = params.get("error_description") || params.get("error");
        if (errDesc) {
          if (active) setError(errDesc);
          return;
        }
        const nextPath = params.get("next") || "/";

        const supabase = getSupabaseBrowserClient();
        const code = params.get("code");
        if (code) {
          const { error: exchErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exchErr) {
            if (active) setError(exchErr.message);
            return;
          }
        }

        const {
          data: { session },
          error: sessErr,
        } = await supabase.auth.getSession();

        if (sessErr || !session?.access_token) {
          if (active) setError("Could not complete Google OAuth sign-in.");
          return;
        }

        const resp = await fetch("/api/v1/auth/supabase-oauth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ access_token: session.access_token }),
        });

        if (!resp.ok) {
          const payload = (await resp.json().catch(() => null)) as { detail?: string } | null;
          if (active) setError(payload?.detail || "Failed to sync Google session with Life OS.");
          return;
        }

        const auth = (await resp.json()) as AuthResponse;
        applyAuthSession(auth);
        router.replace(nextPath.startsWith("/") ? nextPath : "/");
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "OAuth callback failed.");
        }
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [applyAuthSession, router]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {error ? (
              <>
                <ShieldAlert className="h-4 w-4 text-status-danger" />
                Google Connection Failed
              </>
            ) : (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-accent-cyan" />
                Connecting your Google Account...
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-text-secondary">
          {error ? (
            <>
              <p className="text-status-danger">{error}</p>
              <Link href="/login" className="inline-block font-medium text-accent-cyan hover:underline">
                ← Back to Sign In
              </Link>
            </>
          ) : (
            <p>Verifying your Google identity with Supabase and provisioning your workspaces.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
