"use client";

import * as React from "react";
import { AudioWaveform, Box, Clapperboard, Film, Sparkles, Trash2, Video } from "lucide-react";
import { Spotlight } from "@/components/motion-primitives/spotlight";
import { intelligenceApi, type ApiCreatorContent } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function ContentStudioPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [items, setItems] = React.useState<ApiCreatorContent[]>([]);
  const [title, setTitle] = React.useState("");
  const [platform, setPlatform] = React.useState("youtube");
  const [contentType, setContentType] = React.useState("idea");
  const [scheduledFor, setScheduledFor] = React.useState("");
  const [body, setBody] = React.useState("");

  const load = React.useCallback(async () => {
    if (!activeWorkspaceId || !authUser) return;
    setItems(await intelligenceApi.listCreatorContent(activeWorkspaceId));
  }, [activeWorkspaceId, authUser]);

  React.useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !title.trim()) return;
    await intelligenceApi.createCreatorContent(activeWorkspaceId, {
      title: title.trim(),
      platform,
      content_type: contentType,
      scheduled_for: scheduledFor || null,
      body_markdown: body,
      status: "idea",
    });
    setTitle("");
    setBody("");
    setScheduledFor("");
    await load();
  };

  const handleStatusChange = async (id: string, status: string) => {
    if (!activeWorkspaceId) return;
    await intelligenceApi.updateCreatorContent(activeWorkspaceId, id, { status });
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!activeWorkspaceId) return;
    await intelligenceApi.deleteCreatorContent(activeWorkspaceId, id);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content Studio (Creator OS)"
        description="Manage editorial ideas, scripts, drafts, and manual publishing schedules. Never auto-publishes externally."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 10"
      />

      {!authUser ? (
        <EmptyState
          icon={Sparkles}
          title="Sign in to access Content Studio"
          description="Editorial drafts and publishing calendars are stored strictly inside your workspace."
        />
      ) : (
        <div className="space-y-6">
          {/* Motion & Media Studio Pipeline (Local/Ubuntu Engines) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clapperboard className="h-4 w-4 text-accent-cyan" />
                Motion &amp; Media Studio Pipeline (Local / Ubuntu Engines)
              </CardTitle>
              <span className="text-[11px] text-text-muted">
                Click any engine to pre-fill a production script draft
              </span>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  name: "Manim Community",
                  role: "Mathematical & vector motion graphics (Python)",
                  icon: Film,
                  template: "Manim Scene: Animate THOMU Life OS cash-flow & goal vectors at 60fps.",
                  type: "script",
                },
                {
                  name: "Blender MCP",
                  role: "AI-driven 3D scenes & GLB asset export",
                  icon: Box,
                  template: "Blender MCP: Generate 3D NKT Charge Hub architectural render & export GLB.",
                  type: "script",
                },
                {
                  name: "Librosa Audio DSP",
                  role: "Beat detection & audio-reactive motion keyframes",
                  icon: AudioWaveform,
                  template: "Librosa Pipeline: Extract BPM & onset envelopes to drive Three.js shader pulses.",
                  type: "script",
                },
                {
                  name: "Video-Shotcraft",
                  role: "Automated shot composition & cut pacing",
                  icon: Video,
                  template: "Video-Shotcraft: Structure B-roll cuts, aspect ratios, and hook pacing.",
                  type: "script",
                },
                {
                  name: "PixelFX",
                  role: "Post-processing, color LUTs & particle overlays",
                  icon: Sparkles,
                  template: "PixelFX Pass: Apply cyan/gold bloom LUT and crisp HUD overlays.",
                  type: "script",
                },
                {
                  name: "Lemo-OpusCar",
                  role: "AI motion & scene synthesis workflow",
                  icon: Clapperboard,
                  template: "Lemo-OpusCar: Synthesize camera path and hero motion sequence.",
                  type: "script",
                },
              ].map((engine) => {
                const Icon = engine.icon;
                return (
                  <button
                    key={engine.name}
                    type="button"
                    onClick={() => {
                      setTitle(`${engine.name} Production`);
                      setContentType(engine.type);
                      setBody(engine.template);
                    }}
                    className="group relative overflow-hidden rounded-xl border border-border-subtle bg-bg-secondary/80 p-3.5 text-left transition hover:border-accent-cyan/40"
                  >
                    <Spotlight size={150} />
                    <div className="relative z-10 flex items-center gap-2">
                      <Icon className="h-4 w-4 text-accent-cyan" />
                      <span className="text-xs font-semibold text-text-primary">{engine.name}</span>
                    </div>
                    <p className="relative z-10 mt-1 text-[11px] text-text-secondary">
                      {engine.role}
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Capture Idea / Draft</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="text-xs text-text-secondary">Title</label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Local AI Workflow Architecture"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Platform</label>
                    <Select value={platform} onChange={(e) => setPlatform(e.target.value)}>
                      <option value="youtube">YouTube</option>
                      <option value="blog">Blog / Article</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="x">X / Thread</option>
                      <option value="newsletter">Newsletter</option>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Format</label>
                    <Select value={contentType} onChange={(e) => setContentType(e.target.value)}>
                      <option value="idea">Idea</option>
                      <option value="script">Script</option>
                      <option value="draft">Draft</option>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Target Date (optional)</label>
                  <Input type="date" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-text-secondary">Outline / Script Notes</label>
                  <Textarea
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Markdown outline..."
                  />
                </div>
                <Button type="submit" className="w-full">
                  Save to Studio
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Editorial Pipeline ({items.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.length === 0 ? (
                <p className="text-sm text-text-muted">No editorial items yet.</p>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border-subtle bg-bg-secondary p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-text-primary">{item.title}</p>
                        <p className="text-xs text-text-secondary">
                          {item.platform} · {item.content_type}
                          {item.scheduled_for ? ` · Target ${item.scheduled_for}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="cyan">{item.status}</Badge>
                        <Select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          className="h-8 w-36 text-xs"
                        >
                          <option value="idea">idea</option>
                          <option value="drafting">drafting</option>
                          <option value="scheduled">scheduled</option>
                          <option value="published_manual">published_manual</option>
                        </Select>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                        </Button>
                      </div>
                    </div>
                    {item.body_markdown && (
                      <p className="mt-2 whitespace-pre-wrap text-xs text-text-secondary">
                        {item.body_markdown}
                      </p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
        </div>
      )}
    </div>
  );
}
