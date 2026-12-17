"use client";

import * as React from "react";
import { BookOpen, Plus } from "lucide-react";
import { knowledgeApi, type ApiResearchProject } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function ResearchPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [projects, setProjects] = React.useState<ApiResearchProject[]>([]);
  const [title, setTitle] = React.useState("");
  const [question, setQuestion] = React.useState("");
  const [findings, setFindings] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setProjects(await knowledgeApi.listResearch(activeWorkspaceId));
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Research Centre"
        description="Structured research questions, sources, and findings."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 9"
      />

      {!authUser ? (
        <EmptyState
          icon={BookOpen}
          title="Sign in to manage research briefs"
          description="Research projects and citations are saved per workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>New Research Brief</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!activeWorkspaceId || !title.trim()) return;
                  await knowledgeApi.createResearch(activeWorkspaceId, {
                    title: title.trim(),
                    question: question.trim() || undefined,
                    findings: findings.trim() || undefined,
                  });
                  setTitle("");
                  setQuestion("");
                  setFindings("");
                  await load();
                }}
                className="space-y-3"
              >
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Research topic..."
                />
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Key question..."
                />
                <Textarea
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder="Findings summary..."
                />
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <Plus className="h-3.5 w-3.5" />
                  Save Research
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {projects.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No research briefs yet"
                description="Create a research brief to organize findings and cited sources."
              />
            ) : (
              projects.map((rp) => (
                <Card key={rp.id}>
                  <CardContent className="space-y-2 pt-5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary">{rp.title}</p>
                      <Badge tone="cyan">{rp.status}</Badge>
                    </div>
                    {rp.question ? (
                      <p className="text-text-secondary">
                        <strong>Question:</strong> {rp.question}
                      </p>
                    ) : null}
                    {rp.findings ? (
                      <p className="text-text-secondary">{rp.findings}</p>
                    ) : null}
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
