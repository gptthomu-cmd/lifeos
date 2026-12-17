/** Central FastAPI client for THOMU Life OS (Stages 1-4). */

export interface HealthPayload {
  status: string;
  service: string;
  version: string;
  stage: string;
  environment: string;
  timestamp: string;
  database: string;
  ai_gateway: string;
}

export interface ApiUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface ApiWorkspace {
  id: string;
  name: string;
  slug: string;
  workspace_type: "personal" | "business" | "team" | string;
  role: string;
  created_at: string;
}

export interface AuthResponse {
  access_token?: string | null;
  token_type?: string;
  expires_at?: string | null;
  user: ApiUser;
  workspaces: ApiWorkspace[];
}

export interface ApiTask {
  id: string;
  workspace_id: string;
  created_by_id: string;
  assigned_user_id: string | null;
  project_id: string | null;
  goal_id: string | null;
  parent_task_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  start_date: string | null;
  scheduled_at: string | null;
  completed_at: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  recurrence_rule: string | null;
  tags: string[];
  depends_on_task_ids: string[];
  subtask_count: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiGoal {
  id: string;
  workspace_id: string;
  owner_id: string;
  title: string;
  description: string | null;
  category: string;
  start_date: string | null;
  target_date: string | null;
  status: string;
  priority: string;
  progress: number;
  measurement_type: string;
  target_value: string;
  current_value: string;
  unit: string | null;
  milestone_count: number;
  completed_milestone_count: number;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiMilestone {
  id: string;
  goal_id: string;
  title: string;
  target_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  position: number;
  created_at: string;
}

export interface ApiHabit {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  category: string;
  frequency: string;
  schedule_days: string | null;
  start_date: string;
  target_per_period: number;
  reminder_time: string | null;
  is_active: boolean;
  current_streak: number;
  longest_streak: number;
  completed_today: boolean;
  weekly_completions: number;
  created_at: string;
}

export interface ApiHabitHistory {
  habit: ApiHabit;
  logs: {
    id: string;
    log_date: string;
    completed: boolean;
    count: number;
    notes: string | null;
    corrected_reason: string | null;
  }[];
  heatmap_30d: { date: string; completed: boolean }[];
  monthly_completion_rate: number;
}

export interface ApiCalendarEvent {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
  location: string | null;
  category: string;
  timezone: string;
  related_task_id: string | null;
  related_project_id: string | null;
  reminder_minutes: number[];
  conflicts: string[];
  created_at: string;
  updated_at: string;
}

export interface ApiNote {
  id: string;
  workspace_id: string;
  author_id: string;
  title: string;
  content: string;
  note_type: string;
  is_pinned: boolean;
  related_project_id: string | null;
  related_goal_id: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ApiJournalEntry {
  id: string;
  workspace_id: string;
  user_id: string;
  entry_date: string;
  title: string | null;
  content: string;
  mood: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiProject {
  id: string;
  workspace_id: string;
  owner_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  start_date: string | null;
  deadline: string | null;
  progress: number;
  manual_progress: boolean;
  category: string;
  tags: string[];
  total_tasks: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}

export interface ApiNotification {
  id: string;
  workspace_id: string;
  category: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface DashboardSummary {
  workspace_id: string;
  today_date: string;
  tasks_today_count: number;
  completed_tasks_count: number;
  overdue_tasks_count: number;
  active_projects_count: number;
  active_goals_count: number;
  avg_goal_progress: number;
  upcoming_events_count: number;
  habits_total_count: number;
  habits_completed_today_count: number;
  recent_notes_count: number;
  weekly_completed_tasks: number;
  recent_tasks: ApiTask[];
  recent_projects: ApiProject[];
  recent_goals: ApiGoal[];
  upcoming_events: ApiCalendarEvent[];
  recent_notes: ApiNote[];
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { workspaceId?: string | null } = {}
): Promise<T> {
  const { workspaceId, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has("Content-Type") && rest.body && !(rest.body instanceof FormData)) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (workspaceId) {
    mergedHeaders.set("X-Workspace-Id", workspaceId);
  }

  const targetUrl =
    typeof window !== "undefined" ? path : `${API_BASE_URL}${path}`;

  const response = await fetch(targetUrl, {
    ...rest,
    headers: mergedHeaders,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // keep status text
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function fetchHealthStatus(signal?: AbortSignal): Promise<HealthPayload> {
  return apiFetch<HealthPayload>("/api/v1/health", { signal });
}

export const authApi = {
  register(payload: { email: string; full_name: string; password: string }) {
    return apiFetch<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiFetch<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return apiFetch<{ status: string }>("/api/v1/auth/logout", { method: "POST" });
  },
  me() {
    return apiFetch<AuthResponse>("/api/v1/auth/me");
  },
};

export const workspacesApi = {
  list() {
    return apiFetch<ApiWorkspace[]>("/api/v1/workspaces");
  },
  create(payload: { name: string; workspace_type: "personal" | "business" | "team" }) {
    return apiFetch<ApiWorkspace>("/api/v1/workspaces", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const dashboardApi = {
  summary(workspaceId: string) {
    return apiFetch<DashboardSummary>("/api/v1/dashboard/summary", { workspaceId });
  },
};

export const tasksApi = {
  list(workspaceId: string, params = "") {
    return apiFetch<ApiTask[]>(`/api/v1/tasks${params ? `?${params}` : ""}`, { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiTask>("/api/v1/tasks", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(workspaceId: string, id: string, payload: Record<string, unknown>) {
    return apiFetch<ApiTask>(`/api/v1/tasks/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  complete(workspaceId: string, id: string) {
    return apiFetch<ApiTask>(`/api/v1/tasks/${id}/complete`, {
      workspaceId,
      method: "POST",
    });
  },
  reopen(workspaceId: string, id: string) {
    return apiFetch<ApiTask>(`/api/v1/tasks/${id}/reopen`, {
      workspaceId,
      method: "POST",
    });
  },
  archive(workspaceId: string, id: string) {
    return apiFetch<ApiTask>(`/api/v1/tasks/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
};

export const goalsApi = {
  list(workspaceId: string, params = "") {
    return apiFetch<ApiGoal[]>(`/api/v1/goals${params ? `?${params}` : ""}`, { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiGoal>("/api/v1/goals", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(workspaceId: string, id: string, payload: Record<string, unknown>) {
    return apiFetch<ApiGoal>(`/api/v1/goals/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  milestones(workspaceId: string, goalId: string) {
    return apiFetch<ApiMilestone[]>(`/api/v1/goals/${goalId}/milestones`, { workspaceId });
  },
  addMilestone(workspaceId: string, goalId: string, payload: { title: string; target_date?: string }) {
    return apiFetch<ApiMilestone>(`/api/v1/goals/${goalId}/milestones`, {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  toggleMilestone(workspaceId: string, goalId: string, milestoneId: string, is_completed: boolean) {
    return apiFetch<ApiMilestone>(`/api/v1/goals/${goalId}/milestones/${milestoneId}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify({ is_completed }),
    });
  },
};

export const habitsApi = {
  list(workspaceId: string) {
    return apiFetch<ApiHabit[]>("/api/v1/habits", { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiHabit>("/api/v1/habits", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  checkIn(workspaceId: string, habitId: string, payload: Record<string, unknown>) {
    return apiFetch(`/api/v1/habits/${habitId}/check-ins`, {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  history(workspaceId: string, habitId: string) {
    return apiFetch<ApiHabitHistory>(`/api/v1/habits/${habitId}/history`, { workspaceId });
  },
};

export const calendarApi = {
  list(workspaceId: string) {
    return apiFetch<ApiCalendarEvent[]>("/api/v1/calendar/events", { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiCalendarEvent>("/api/v1/calendar/events", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  archive(workspaceId: string, id: string) {
    return apiFetch<ApiCalendarEvent>(`/api/v1/calendar/events/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
};

export const notesApi = {
  list(workspaceId: string, params = "") {
    return apiFetch<ApiNote[]>(`/api/v1/notes${params ? `?${params}` : ""}`, { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiNote>("/api/v1/notes", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(workspaceId: string, id: string, payload: Record<string, unknown>) {
    return apiFetch<ApiNote>(`/api/v1/notes/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  archive(workspaceId: string, id: string) {
    return apiFetch<ApiNote>(`/api/v1/notes/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
};

export const journalApi = {
  list(workspaceId: string, params = "") {
    return apiFetch<ApiJournalEntry[]>(`/api/v1/journal${params ? `?${params}` : ""}`, {
      workspaceId,
    });
  },
  create(workspaceId: string, payload: { title?: string; content: string; mood?: string; entry_date?: string }) {
    return apiFetch<ApiJournalEntry>("/api/v1/journal", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const projectsApi = {
  list(workspaceId: string, params = "") {
    return apiFetch<ApiProject[]>(`/api/v1/projects${params ? `?${params}` : ""}`, { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiProject>("/api/v1/projects", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(workspaceId: string, id: string, payload: Record<string, unknown>) {
    return apiFetch<ApiProject>(`/api/v1/projects/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  tasks(workspaceId: string, id: string) {
    return apiFetch<ApiTask[]>(`/api/v1/projects/${id}/tasks`, { workspaceId });
  },
  activity(workspaceId: string, id: string) {
    return apiFetch<{ id: string; action: string; summary: string; created_at: string }[]>(
      `/api/v1/projects/${id}/activity`,
      { workspaceId }
    );
  },
};

export const notificationsApi = {
  list(workspaceId: string) {
    return apiFetch<ApiNotification[]>("/api/v1/notifications", { workspaceId });
  },
  markRead(workspaceId: string, id: string) {
    return apiFetch<ApiNotification>(`/api/v1/notifications/${id}/read`, {
      workspaceId,
      method: "POST",
    });
  },
};
