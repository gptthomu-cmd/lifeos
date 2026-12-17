"use client";

import * as React from "react";
import Link from "next/link";
import { Brain, Search } from "lucide-react";
import { knowledgeApi, type ApiKnowledgeCitation } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function SecondBrainPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [query, setQuery] = React.useState("");
  const [citations, setCitations] = React.useState<ApiKnowledgeCitation[] | null>(
    null
  );

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !query.trim()) return;
    const res = await knowledgeApi.search(activeWorkspaceId, query.trim());
    setCitations(res.citations);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Second Brain & Cited Retrieval"
        description="Workspace-isolated hybrid retrieval across extracted documents and notes with verifiable source citations."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 9"
        actions={
          <div className="flex gap-2">
            <Link href="/documents">
              <Button variant="outline" size="sm">
                Documents
              </Button>
            </Link>
            <Link href="/learning">
              <Button variant="outline" size="sm">
                Learning Hub
              </Button>
            </Link>
            <Link href="/research">
              <Button variant="outline" size="sm">
                Research Centre
              </Button>
            </Link>
          </div>
        }
      />

      {!authUser ? (
        <EmptyState
          icon={Brain}
          title="Sign in to search your Second Brain"
          description="Knowledge retrieval never crosses workspace boundaries."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Search Authorized Knowledge &amp; Citations</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={runSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search across document chunks and notes..."
                    className="pl-9"
                  />
                </div>
                <Button type="submit" variant="primary" disabled={!query.trim()}>
                  Search
                </Button>
              </form>
            </CardContent>
          </Card>

          {citations !== null ? (
            citations.length === 0 ? (
              <EmptyState
                icon={Brain}
                title="No matching excerpts found"
                description="No invented citations — upload documents or add notes in this workspace first."
              />
            ) : (
              <div className="space-y-3">
                {citations.map((c, idx) => (
                  <Card key={`${c.source_id}-${idx}`}>
                    <CardContent className="space-y-2 pt-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-text-primary">
                          {c.title}
                        </p>
                        <Badge tone="cyan">
                          {c.source_type}
                          {c.chunk_index !== null ? ` #${c.chunk_index}` : ""}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-text-secondary">
                        {c.excerpt}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )
          ) : null}
        </div>
      )}
    </div>
  );
}
