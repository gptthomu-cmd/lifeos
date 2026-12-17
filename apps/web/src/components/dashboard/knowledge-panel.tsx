"use client";

import { BookOpen, FileText, GraduationCap, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";

export function KnowledgePanel() {
  const { notes, openQuickCreate } = useAppState();

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="Knowledge & Learning"
            subtitle="Recent notes, documents & active learning tracks"
            icon={BookOpen}
            href="/notes"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("note")}
              >
                <Plus className="h-3.5 w-3.5" />
                Quick Capture
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {notes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No notes captured yet"
            description="Capture a quick note or idea to preview knowledge cards. Full Markdown & Second Brain linking arrive in Stage 4+."
            actionLabel="Capture Note"
            onAction={() => openQuickCreate("note")}
          />
        ) : (
          <ul className="space-y-2">
            {notes.slice(0, 4).map((note) => (
              <li
                key={note.id}
                className="rounded-lg border border-border-subtle bg-bg-secondary p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-text-primary">
                    {note.title}
                  </p>
                  <Badge tone="cyan">{note.category}</Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-text-secondary">
                  {note.content}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-text-primary">
              <FileText className="h-3.5 w-3.5 text-accent-cyan" />
              Documents Library
            </div>
            <p className="mt-1 text-[11px] text-text-muted">
              0 documents • Scheduled for Future Stage
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-text-primary">
              <GraduationCap className="h-3.5 w-3.5 text-accent-teal" />
              Learning Hub
            </div>
            <p className="mt-1 text-[11px] text-text-muted">
              0 active courses • Scheduled for Future Stage
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
