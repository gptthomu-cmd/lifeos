"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, Plus, Trash2, Users } from "lucide-react";
import { profilesApi, type ApiSubProfile } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

const AVATAR_COLORS = ["#22D3EE", "#14B8A6", "#D6B56D", "#A78BFA", "#F472B6"];

export default function ProfilesPage() {
  const router = useRouter();
  const { authUser } = useAppState();
  const [profiles, setProfiles] = React.useState<ApiSubProfile[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [pinTarget, setPinTarget] = React.useState<ApiSubProfile | null>(null);
  const [pinInput, setPinInput] = React.useState("");
  const [pinError, setPinError] = React.useState<string | null>(null);

  const [newName, setNewName] = React.useState("");
  const [newColor, setNewColor] = React.useState("#14B8A6");
  const [newRole, setNewRole] = React.useState<"secondary" | "restricted">("secondary");
  const [newPin, setNewPin] = React.useState("");
  const [createError, setCreateError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!authUser) return;
    const res = await profilesApi.list();
    setProfiles(res.profiles);
    setActiveId(res.active_profile_id);
  }, [authUser]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleSelectProfile = async (profile: ApiSubProfile) => {
    setPinError(null);
    if (profile.has_pin) {
      setPinTarget(profile);
      setPinInput("");
      return;
    }
    await profilesApi.select(profile.id);
    setActiveId(profile.id);
    router.push("/");
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    setPinError(null);
    try {
      await profilesApi.select(pinTarget.id, pinInput);
      setActiveId(pinTarget.id);
      setPinTarget(null);
      router.push("/");
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Invalid PIN");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!newName.trim()) return;
    if (newPin && newPin.length < 4) {
      setCreateError("Optional PIN must be 4–12 characters.");
      return;
    }
    try {
      await profilesApi.create({
        display_name: newName.trim(),
        avatar_color: newColor,
        profile_role: newRole,
        pin: newPin.trim() || undefined,
      });
      setNewName("");
      setNewPin("");
      await load();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not add profile.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Who's using THOMU Life OS?"
        description="Switch between your primary profile and secondary family/team profiles under your main account."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Multi-Profile"
      />

      {!authUser ? (
        <EmptyState
          icon={Users}
          title="Sign in to manage account profiles"
          description="Sign in with your main email and password first, then add or switch secondary profiles like Netflix."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {profiles.map((p) => {
              const isActive = p.id === activeId;
              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col items-center rounded-2xl border bg-bg-card p-5 text-center transition ${
                    isActive
                      ? "border-accent-cyan shadow-glowCyan"
                      : "border-border-subtle hover:border-accent-cyan/45"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleSelectProfile(p)}
                    className="flex w-full flex-col items-center focus:outline-none"
                  >
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold text-bg-primary shadow-md"
                      style={{ backgroundColor: p.avatar_color }}
                    >
                      {p.display_name.slice(0, 1).toUpperCase()}
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                      {p.display_name}
                      {p.has_pin && <Lock className="h-3 w-3 text-accent-gold" />}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge tone={isActive ? "cyan" : "default"}>
                        {isActive ? (
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        ) : (
                          p.profile_role
                        )}
                      </Badge>
                    </div>
                  </button>

                  {!p.is_primary && (
                    <button
                      type="button"
                      aria-label={`Delete ${p.display_name}`}
                      onClick={async () => {
                        await profilesApi.remove(p.id);
                        await load();
                      }}
                      className="mt-3 inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-status-danger"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {pinTarget && (
            <Card className="mx-auto max-w-sm border-accent-gold/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="h-4 w-4 text-accent-gold" />
                  Enter PIN for {pinTarget.display_name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePinSubmit} className="space-y-3">
                  <Input
                    type="password"
                    autoFocus
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter profile PIN"
                  />
                  <FieldError message={pinError} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setPinTarget(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Unlock Profile
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Secondary Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
                <div>
                  <label className="text-xs text-text-secondary">Profile Name</label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Family / Co-Founder"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Role</label>
                  <Select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as "secondary" | "restricted")}
                  >
                    <option value="secondary">Secondary User</option>
                    <option value="restricted">Restricted / Kid</option>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Optional PIN (4+ chars)</label>
                  <Input
                    type="password"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="Optional lock PIN"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {AVATAR_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Select color ${c}`}
                        onClick={() => setNewColor(c)}
                        className={`h-6 w-6 rounded-full border-2 ${
                          newColor === c ? "border-white scale-110" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <Button type="submit" size="sm" className="ml-auto">
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </form>
              <FieldError message={createError} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
