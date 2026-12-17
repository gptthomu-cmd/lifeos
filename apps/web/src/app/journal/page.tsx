"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, NotebookPen, Plus } from "lucide-react";
import { journalApi, type ApiJournalEntry } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";

export default function JournalPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [entries, setEntries] = React.useState<ApiJournalEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [mood, setMood] = React.useState("");
  const [content, setContent] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const loadEntries = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setEntries(await journalApi.list(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    if (!content.trim()) {
      setError("Please write your reflection before saving.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await journalApi.create(activeWorkspaceId, {
        title: title.trim() || undefined,
        mood: mood.trim() || undefined,
        content: content.trim(),
      });
      setTitle("");
      setMood("");
      setContent("");
      await loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save journal entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Private Journal"
        description="Private-by-default daily reflections accessible only to you (never sent to external AI services)."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
      />

      {!authUser ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 text-accent-teal" />
              <div className="text-xs text-text-secondary">
                <p className="text-sm font-semibold text-text-primary">
                  Sign in required for Private Journal
                </p>
                <p className="mt-0.5">
                  Journal entries are strictly scoped to your authenticated user ID.
                </p>
              </div>
            </div>
            <Link href="/login">
              <Button variant="primary" size="sm">
                Sign In
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>New Reflection</CardTitle>
              <Badge tone="teal">
                <Lock className="h-3 w-3" />
                Private
              </Badge>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-3">
                <div>
                  <FieldLabel htmlFor="j-title">Title (optional)</FieldLabel>
                  <Input
                    id="j-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Evening reflection"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="j-mood">Mood (optional, user-entered)</FieldLabel>
                  <Input
                    id="j-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    placeholder="Focused, calm, energized..."
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="j-content">Reflection</FieldLabel>
                  <Textarea
                    id="j-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write freely..."
                    className="mt-1 min-h-[120px]"
                  />
                </div>
                <FieldError message={error} />
                <Button type="submit" variant="primary" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Private Entry"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-7">
            {loading && entries.length === 0 ? (
              <LoadingState message="Loading journal entries..." />
            ) : entries.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="No journal entries yet"
                description="Your private reflections will appear here by date."
              />
            ) : (
              entries.map((entry) => (
                <Card key={entry.id}>
                  <CardContent className="space-y-2 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary">
                        {entry.title || entry.entry_date}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {entry.mood ? <Badge tone="gold">{entry.mood}</Badge> : null}
                        <Badge tone="default">{entry.entry_date}</Badge>
                      </div>
                    </div>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                      {entry.content}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
