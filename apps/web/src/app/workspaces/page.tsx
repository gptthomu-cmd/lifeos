"use client";

import * as React from "react";
import Link from "next/link";
import { Briefcase, CheckCircle2, Lock, Plus, User } from "lucide-react";
import { workspacesApi } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input, Select } from "@/components/ui/input";

export default function WorkspacesPage() {
  const {
    authUser,
    authorizedWorkspaces,
    activeWorkspaceRecord,
    selectWorkspaceById,
    refreshAuth,
    activeWorkspace,
    setActiveWorkspace,
  } = useAppState();

  const [newName, setNewName] = React.useState("");
  const [newType, setNewType] = React.useState<"personal" | "business" | "team">("business");
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setError("Workspace name is required.");
      return;
    }
    setError(null);
    setCreating(true);
    try {
      await workspacesApi.create({
        name: newName.trim(),
        workspace_type: newType,
      });
      setNewName("");
      await refreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspaces"
        description="Isolated Personal, Business, and Team environments enforced by backend memberships."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 3"
      />

      {authUser ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {authorizedWorkspaces.map((ws) => {
              const isSelected = ws.id === activeWorkspaceRecord?.id;
              const isBiz = ws.workspace_type === "business";
              const Icon = isBiz ? Briefcase : User;
              return (
                <Card
                  key={ws.id}
                  className={
                    isSelected
                      ? isBiz
                        ? "border-accent-gold/50"
                        : "border-accent-cyan/50"
                      : undefined
                  }
                >
                  <CardHeader>
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isBiz ? "text-accent-gold" : "text-accent-cyan"
                        }`}
                      />
                      <CardTitle>{ws.name}</CardTitle>
                    </div>
                    {isSelected ? (
                      <Badge tone={isBiz ? "gold" : "cyan"}>
                        <CheckCircle2 className="h-3 w-3" />
                        Active ({ws.role})
                      </Badge>
                    ) : (
                      <Badge tone="default">{ws.workspace_type}</Badge>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="font-mono text-[11px] text-text-muted">
                      ID: {ws.id}
                    </p>
                    <Button
                      variant={isSelected ? "secondary" : isBiz ? "gold" : "primary"}
                      size="sm"
                      disabled={isSelected}
                      onClick={() => selectWorkspaceById(ws.id)}
                    >
                      {isSelected ? "Currently Active" : "Activate Workspace"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Create Additional Workspace</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
              >
                <div>
                  <FieldLabel htmlFor="ws-name">Workspace Name</FieldLabel>
                  <Input
                    id="ws-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., NKT Operations"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="ws-type">Type</FieldLabel>
                  <Select
                    id="ws-type"
                    value={newType}
                    onChange={(e) =>
                      setNewType(
                        e.target.value as "personal" | "business" | "team"
                      )
                    }
                    className="mt-1.5"
                  >
                    <option value="personal">Personal</option>
                    <option value="business">Business</option>
                    <option value="team">Team</option>
                  </Select>
                </div>
                <Button type="submit" variant="primary" disabled={creating}>
                  <Plus className="h-4 w-4" />
                  {creating ? "Creating..." : "Create Workspace"}
                </Button>
              </form>
              <div className="mt-4 border-t border-border-subtle pt-3">
                <p className="mb-2 text-xs font-medium text-text-secondary">
                  Quick-Provision NKT Business Workspaces (Isolated Ledgers):
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "NKT Group",
                    "NKT Vessels House",
                    "Nedumpurath Towers",
                    "NKT Charge Hub",
                  ].map((preset) => {
                    const exists = authorizedWorkspaces.some(
                      (w) => w.name.toLowerCase() === preset.toLowerCase()
                    );
                    return (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant={exists ? "secondary" : "outline"}
                        disabled={exists || creating}
                        onClick={async () => {
                          setCreating(true);
                          setError(null);
                          try {
                            await workspacesApi.create({
                              name: preset,
                              workspace_type: "business",
                            });
                            await refreshAuth();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Failed to create workspace."
                            );
                          } finally {
                            setCreating(false);
                          }
                        }}
                      >
                        {exists ? `✓ ${preset}` : `+ ${preset}`}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <FieldError message={error} />
            </CardContent>
          </Card>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className={activeWorkspace === "personal" ? "border-accent-cyan/50" : undefined}>
            <CardHeader>
              <CardTitle>Personal Workspace (Preview)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-text-secondary">
                Sign in to load your database-backed Personal Workspace.
              </p>
              <div className="flex gap-2">
                <Button
                  variant={activeWorkspace === "personal" ? "secondary" : "primary"}
                  size="sm"
                  onClick={() => setActiveWorkspace("personal")}
                >
                  Preview Personal
                </Button>
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className={activeWorkspace === "business" ? "border-accent-gold/50" : undefined}>
            <CardHeader>
              <CardTitle>Business Workspace (Preview)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-text-secondary">
                Sign in to load your database-backed Business Workspace.
              </p>
              <div className="flex gap-2">
                <Button
                  variant={activeWorkspace === "business" ? "secondary" : "gold"}
                  size="sm"
                  onClick={() => setActiveWorkspace("business")}
                >
                  Preview Business
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="flex items-start gap-3 pt-5 text-xs text-text-secondary">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" />
          <p>
            <strong className="text-text-primary">Backend Authorization:</strong>{" "}
            Every workspace-owned API endpoint verifies membership in the{" "}
            <code className="rounded bg-bg-secondary px-1 py-0.5 text-accent-cyan">
              memberships
            </code>{" "}
            table before returning or mutating data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
