"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { authApi } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { GoogleConnectButton } from "@/components/auth/google-connect-button";

export default function RegisterPage() {
  const router = useRouter();
  const { applyAuthSession } = useAppState();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const auth = await authApi.register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      applyAuthSession(auth);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card className="shadow-glowCyan">
        <CardHeader className="border-b border-border-subtle pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-teal/40 bg-bg-secondary text-accent-teal">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <CardTitle>Create Your THOMU Life OS Account</CardTitle>
              <CardDescription>
                Automatically provisions isolated Personal &amp; Business workspaces.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <FieldLabel htmlFor="reg-name">Full Name</FieldLabel>
              <Input
                id="reg-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Thomu"
                className="mt-1.5"
              />
            </div>

            <div>
              <FieldLabel htmlFor="reg-email">Email</FieldLabel>
              <Input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <FieldLabel htmlFor="reg-password">Password (min 8 chars)</FieldLabel>
              <Input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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
              {submitting ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-text-muted">
            <span className="h-px flex-1 bg-border-subtle" />
            <span>OR</span>
            <span className="h-px flex-1 bg-border-subtle" />
          </div>

          <GoogleConnectButton label="Sign up with Google" redirectNext="/" />

          <p className="mt-4 text-center text-xs text-text-secondary">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent-cyan hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
