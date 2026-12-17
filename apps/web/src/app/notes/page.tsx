"use client";

import * as React from "react";
import { FileText, Plus, Search } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotesPage() {
  const { notes, openQuickCreate, activeWorkspace } = useAppState();
  const [query, setQuery] = React.useState("");

  const filtered = notes.filter(
    (n) =>
      !query.trim() ||
      n.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      n.content.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        description={`Quick notes and ideas in your ${activeWorkspace} workspace. Full Markdown editor & tag links arrive in Stage 4.`}
        maturity="prototype"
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
          placeholder="Search session notes..."
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes yet"
          description="Create a prototype note or capture an idea to preview knowledge cards."
          actionLabel="Add Note"
          onAction={() => openQuickCreate("note")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((note) => (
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
