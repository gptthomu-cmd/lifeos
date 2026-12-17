"use client";

import * as React from "react";
import { Sparkles, Trash2 } from "lucide-react";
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
      )}
    </div>
  );
}
