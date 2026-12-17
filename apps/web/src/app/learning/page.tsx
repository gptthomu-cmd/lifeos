"use client";

import * as React from "react";
import { CheckCircle2, Circle, GraduationCap, Plus } from "lucide-react";
import { knowledgeApi, type ApiCourse } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";

export default function LearningPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [courses, setCourses] = React.useState<ApiCourse[]>([]);
  const [title, setTitle] = React.useState("");
  const [source, setSource] = React.useState("");
  const [lessonInput, setLessonInput] = React.useState<Record<string, string>>({});

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setCourses(await knowledgeApi.listCourses(activeWorkspaceId));
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Hub"
        description="Track courses, lessons, and study progress per workspace."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 9"
      />

      {!authUser ? (
        <EmptyState
          icon={GraduationCap}
          title="Sign in to track learning courses"
          description="Courses and lesson progress are saved in your workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Add Course / Track</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!activeWorkspaceId || !title.trim()) return;
                  await knowledgeApi.createCourse(activeWorkspaceId, {
                    title: title.trim(),
                    provider_or_source: source.trim() || undefined,
                  });
                  setTitle("");
                  setSource("");
                  await load();
                }}
                className="space-y-3"
              >
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Course title..."
                />
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Provider / book / source..."
                />
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <Plus className="h-3.5 w-3.5" />
                  Create Course
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {courses.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="No courses added yet"
                description="Add a course or book to track lesson completion."
              />
            ) : (
              courses.map((c) => (
                <Card key={c.id}>
                  <CardContent className="space-y-3 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{c.title}</p>
                        {c.provider_or_source ? (
                          <p className="text-xs text-text-secondary">
                            {c.provider_or_source}
                          </p>
                        ) : null}
                      </div>
                      <Badge tone="teal">{c.progress_pct}%</Badge>
                    </div>
                    <ProgressBar value={c.progress_pct} tone="teal" label={c.title} />
                    <div className="space-y-1.5">
                      {c.lessons.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={async () => {
                            if (!activeWorkspaceId) return;
                            await knowledgeApi.toggleLesson(activeWorkspaceId, c.id, l.id);
                            await load();
                          }}
                          className="flex w-full items-center gap-2 rounded-md bg-bg-secondary px-2.5 py-1.5 text-left text-xs"
                        >
                          {l.is_completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-accent-teal" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-text-muted" />
                          )}
                          <span className={l.is_completed ? "text-text-muted line-through" : "text-text-primary"}>
                            {l.title}
                          </span>
                        </button>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <Input
                          value={lessonInput[c.id] ?? ""}
                          onChange={(e) =>
                            setLessonInput((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          placeholder="Add lesson..."
                          className="h-8 text-xs"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            if (!activeWorkspaceId) return;
                            const lt = (lessonInput[c.id] || "").trim();
                            if (!lt) return;
                            await knowledgeApi.addLesson(activeWorkspaceId, c.id, lt);
                            setLessonInput((prev) => ({ ...prev, [c.id]: "" }));
                            await load();
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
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
