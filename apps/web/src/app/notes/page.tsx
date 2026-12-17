"use client";

import * as React from "react";
import { Archive, FileText, Pin, Plus, Search } from "lucide-react";
import { notesApi, type ApiNote } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";

export default function NotesPage() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    dataVersion,
    notifyDataChanged,
    notes: guestNotes,
    openQuickCreate,
  } = useAppState();
  const [dbNotes, setDbNotes] = React.useState<ApiNote[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const loadNotes = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("search", query.trim());
      setDbNotes(await notesApi.list(activeWorkspaceId, params.toString()));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId, query]);

  React.useEffect(() => {
    void loadNotes();
  }, [loadNotes, dataVersion]);

  const togglePin = async (note: ApiNote) => {
    if (!activeWorkspaceId) return;
    await notesApi.update(activeWorkspaceId, note.id, { is_pinned: !note.is_pinned });
    notifyDataChanged();
  };

  const archiveNote = async (id: string) => {
    if (!activeWorkspaceId) return;
    await notesApi.archive(activeWorkspaceId, id);
    notifyDataChanged();
  };

  const filteredGuest = guestNotes.filter(
    (n) =>
      !query.trim() ||
      n.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      n.content.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        description={`Markdown knowledge capture in your ${activeWorkspace} workspace with pinning, tags, and search.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
        actions={
          <Button variant="primary" size="sm" onClick={() => openQuickCreate("note")}>
            <Plus className="h-3.5 w-3.5" />
            Add Note
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes..."
          className="pl-9"
        />
      </div>

      {authUser ? (
        loading && dbNotes.length === 0 ? (
          <LoadingState message="Loading notes..." />
        ) : dbNotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No notes yet"
            description="Capture a note or idea and organize it with tags."
            actionLabel="Add Note"
            onAction={() => openQuickCreate("note")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {dbNotes.map((note) => (
              <Card key={note.id}>
                <CardContent className="space-y-2.5 pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-text-primary">
                      {note.title}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Badge tone="cyan">{note.note_type}</Badge>
                      <button
                        type="button"
                        onClick={() => void togglePin(note)}
                        aria-label="Toggle pin"
                        className={
                          note.is_pinned ? "text-accent-gold" : "text-text-muted hover:text-text-primary"
                        }
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void archiveNote(note.id)}
                        aria-label="Archive note"
                        className="text-text-muted hover:text-status-danger"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                    {note.content}
                  </p>
                  {note.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {note.tags.map((t) => (
                        <Badge key={t} tone="default">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : filteredGuest.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes yet"
          description="Sign in to save notes to the database, or create a session preview note."
          actionLabel="Add Note"
          onAction={() => openQuickCreate("note")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredGuest.map((note) => (
            <Card key={note.id}>
              <CardContent className="space-y-2 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-text-primary">
                    {note.title}
                  </p>
                  <Badge tone="cyan">{note.category}</Badge>
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                  {note.content}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
