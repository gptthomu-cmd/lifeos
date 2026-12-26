"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { authApi } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { GoogleConnectButton } from "@/components/auth/google-connect-button";

export default function LoginPage() {
  const router = useRouter();
  const { applyAuthSession } = useAppState();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const auth = await authApi.login({ email: email.trim(), password });
      applyAuthSession(auth);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card className="shadow-glowCyan">
        <CardHeader className="border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-secondary text-accent-cyan">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <CardTitle>Sign in to THOMU Life OS</CardTitle>
              <CardDescription>
                Authenticate to unlock database-backed workspaces.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <FieldLabel htmlFor="login-email">Email</FieldLabel>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <Input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>

            <FieldError message={error} />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-text-muted">
            <span className="h-px flex-1 bg-border-subtle" />
            <span>OR</span>
            <span className="h-px flex-1 bg-border-subtle" />
          </div>

          <GoogleConnectButton label="Continue with Google" redirectNext="/" />

          <p className="mt-4 text-center text-xs text-text-secondary">
            New to THOMU Life OS?{" "}
            <Link href="/register" className="font-medium text-accent-cyan hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
