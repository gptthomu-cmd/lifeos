"use client";

import * as React from "react";
import { Gamepad2, Plus, Trash2 } from "lucide-react";
import { hobbiesApi, type ApiHobbyItem } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function HobbiesPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [items, setItems] = React.useState<ApiHobbyItem[]>([]);
  const [filterCat, setFilterCat] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<"gaming" | "hardware" | "3d_printing" | "hobby">("gaming");
  const [spec, setSpec] = React.useState("");
  const [hours, setHours] = React.useState("0");
  const [notes, setNotes] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setItems(await hobbiesApi.list(activeWorkspaceId, filterCat || undefined));
  }, [authUser, activeWorkspaceId, filterCat]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !title.trim()) return;
    await hobbiesApi.create(activeWorkspaceId, {
      title: title.trim(),
      category,
      platform_or_spec: spec.trim() || undefined,
      hours_or_count: Number(hours) || 0,
      notes: notes.trim() || undefined,
    });
    setTitle("");
    setSpec("");
    setHours("0");
    setNotes("");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gaming, Hardware & 3D Printing"
        description="Track games, PC hardware builds, 3D printing projects, filament/material notes, and personal hobbies."
        maturity={authUser ? "active" : "prototype"}
        targetStage="v1.1"
      />

      {!authUser ? (
        <EmptyState
          icon={Gamepad2}
          title="Sign in to manage Gaming & Hobbies"
          description="Your game library, hardware specs, and 3D print logs are saved strictly inside your workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Entry</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="text-xs text-text-secondary">Title</label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Elden Ring / Bambu Enclosure"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Category</label>
                    <Select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as "gaming" | "hardware" | "3d_printing" | "hobby")
                      }
                    >
                      <option value="gaming">Gaming</option>
                      <option value="hardware">PC Hardware</option>
                      <option value="3d_printing">3D Printing</option>
                      <option value="hobby">Hobby / Collection</option>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Hours / Prints</label>
                    <Input
                      type="number"
                      min={0}
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Platform / Spec / Filament</label>
                  <Input
                    value={spec}
                    onChange={(e) => setSpec(e.target.value)}
                    placeholder="PC / PS5 / PETG / RTX..."
                  />
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Notes</label>
                  <Textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Save Entry
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Library ({items.length})</CardTitle>
              <Select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="h-8 w-40 text-xs"
              >
                <option value="">All Categories</option>
                <option value="gaming">Gaming</option>
                <option value="hardware">PC Hardware</option>
                <option value="3d_printing">3D Printing</option>
                <option value="hobby">Hobbies</option>
              </Select>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {items.length === 0 ? (
                <p className="text-sm text-text-muted">No items recorded yet.</p>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-text-primary">{item.title}</p>
                      <p className="text-xs text-text-secondary">
                        {item.category}
                        {item.platform_or_spec ? ` · ${item.platform_or_spec}` : ""}
                        {` · ${item.hours_or_count} hrs/runs`}
                      </p>
                      {item.notes && <p className="mt-1 text-xs text-text-muted">{item.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="cyan">{item.status}</Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          if (!activeWorkspaceId) return;
                          await hobbiesApi.remove(activeWorkspaceId, item.id);
                          await load();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
