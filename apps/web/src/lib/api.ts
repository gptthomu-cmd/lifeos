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

export interface ApiFinanceAccount {
  id: string;
  workspace_id: string;
  name: string;
  account_type: string;
  institution: string | null;
  currency: string;
  opening_balance: string;
  current_balance: string;
  status: string;
  created_at: string;
}

export interface ApiFinanceTransaction {
  id: string;
  workspace_id: string;
  account_id: string;
  transfer_account_id: string | null;
  transaction_type: string;
  amount: string;
  currency: string;
  tx_date: string;
  category: string;
  subcategory: string | null;
  description: string;
  merchant: string | null;
  notes: string | null;
  tags: string[];
  is_reversed: boolean;
  duplicate_warning: string | null;
  created_at: string;
}

export interface ApiBudget {
  id: string;
  workspace_id: string;
  name: string;
  period_type: string;
  category: string;
  limit_amount: string;
  spent_amount: string;
  remaining_amount: string;
  utilization_pct: number;
  alert_triggered: boolean;
  start_date: string;
  end_date: string;
  alert_threshold_pct: number;
  is_active: boolean;
}

export interface ApiSavingsGoal {
  id: string;
  workspace_id: string;
  name: string;
  goal_type: string;
  target_amount: string;
  current_amount: string;
  progress_pct: number;
  deadline: string | null;
  notes: string | null;
}

export interface ApiFinanceSummary {
  workspace_id: string;
  workspace_type: string;
  currency: string;
  total_balance: string;
  monthly_income: string;
  monthly_expenses: string;
  net_cash_flow: string;
  monthly_savings: string;
  savings_rate_pct: number;
  budget_utilization_pct: number;
  emergency_fund_progress_pct: number;
  accounts_count: number;
  budgets_count: number;
  savings_goals_count: number;
  category_breakdown: { category: string; amount: number }[];
  monthly_trend: { month: string; income: number; expenses: number }[];
  recent_transactions: ApiFinanceTransaction[];
}

export interface ApiWealthSummary {
  workspace_id: string;
  total_account_cash: string;
  total_assets: string;
  total_liabilities: string;
  net_worth: string;
  valuation_disclaimer: string;
  assets: {
    id: string;
    name: string;
    asset_class: string;
    valuation_source: string;
    current_value: string;
    as_of_date: string;
  }[];
  liabilities: {
    id: string;
    name: string;
    liability_type: string;
    balance_owed: string;
    interest_rate: string;
    as_of_date: string;
  }[];
}

export interface ApiAiCfoInsights {
  workspace_id: string;
  savings_rate_pct: number;
  top_spending_category: string | null;
  budget_alerts: string[];
  unusual_transactions: string[];
  suggestions: string[];
  disclaimer: string;
}

export interface CsvPreviewResponse {
  valid_count: number;
  error_count: number;
  duplicate_count: number;
  rows: {
    row_number: number;
    tx_date: string | null;
    transaction_type: string;
    amount: string | null;
    category: string;
    description: string;
    merchant: string | null;
    is_duplicate: boolean;
    error: string | null;
  }[];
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

export const financeApi = {
  summary(workspaceId: string) {
    return apiFetch<ApiFinanceSummary>("/api/v1/finance/summary", { workspaceId });
  },
  aiCfoInsights(workspaceId: string) {
    return apiFetch<ApiAiCfoInsights>("/api/v1/finance/ai-cfo/insights", {
      workspaceId,
    });
  },
  listAccounts(workspaceId: string) {
    return apiFetch<ApiFinanceAccount[]>("/api/v1/finance/accounts", { workspaceId });
  },
  createAccount(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiFinanceAccount>("/api/v1/finance/accounts", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listTransactions(workspaceId: string, params = "") {
    return apiFetch<ApiFinanceTransaction[]>(
      `/api/v1/finance/transactions${params ? `?${params}` : ""}`,
      { workspaceId }
    );
  },
  createTransaction(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiFinanceTransaction>("/api/v1/finance/transactions", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  reverseTransaction(workspaceId: string, id: string) {
    return apiFetch<ApiFinanceTransaction>(
      `/api/v1/finance/transactions/${id}/reverse`,
      { workspaceId, method: "POST" }
    );
  },
  previewCsv(workspaceId: string, payload: { account_id: string; csv_text: string }) {
    return apiFetch<CsvPreviewResponse>(
      "/api/v1/finance/transactions/import-preview",
      { workspaceId, method: "POST", body: JSON.stringify(payload) }
    );
  },
  confirmCsv(
    workspaceId: string,
    payload: { account_id: string; rows: CsvPreviewResponse["rows"] }
  ) {
    return apiFetch<ApiFinanceTransaction[]>(
      "/api/v1/finance/transactions/import-confirm",
      { workspaceId, method: "POST", body: JSON.stringify(payload) }
    );
  },
  listBudgets(workspaceId: string) {
    return apiFetch<ApiBudget[]>("/api/v1/finance/budgets", { workspaceId });
  },
  createBudget(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiBudget>("/api/v1/finance/budgets", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listSavingsGoals(workspaceId: string) {
    return apiFetch<ApiSavingsGoal[]>("/api/v1/finance/savings-goals", {
      workspaceId,
    });
  },
  createSavingsGoal(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiSavingsGoal>("/api/v1/finance/savings-goals", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  contributeSavings(
    workspaceId: string,
    goalId: string,
    payload: Record<string, unknown>
  ) {
    return apiFetch<ApiSavingsGoal>(
      `/api/v1/finance/savings-goals/${goalId}/contributions`,
      { workspaceId, method: "POST", body: JSON.stringify(payload) }
    );
  },
  wealthSummary(workspaceId: string) {
    return apiFetch<ApiWealthSummary>("/api/v1/finance/wealth/summary", {
      workspaceId,
    });
  },
  createWealthAsset(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch("/api/v1/finance/wealth/assets", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createWealthLiability(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch("/api/v1/finance/wealth/liabilities", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export interface ApiAiGatewayStatus {
  local_provider: string;
  ollama_base_url: string;
  ollama_online: boolean;
  configured_model: string;
  available_models: string[];
  cloud_provider_enabled: boolean;
  privacy_notice: string;
}

export interface ApiAgentDef {
  key: string;
  name: string;
  purpose: string;
  max_permission: string;
  supported_tools: string[];
}

export interface ApiAiConversation {
  id: string;
  workspace_id: string;
  title: string;
  agent_key: string;
  provider: string;
  model_name: string;
  created_at: string;
  updated_at: string;
}

export interface ApiAiMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  provider_used: string | null;
  model_used: string | null;
  created_at: string;
}

export interface ApiAiToolRun {
  id: string;
  workspace_id: string;
  conversation_id: string | null;
  agent_key: string;
  tool_name: string;
  permission_level: string;
  status: string;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown> | null;
  created_at: string;
  executed_at: string | null;
}

export interface ApiAiMemory {
  id: string;
  workspace_id: string;
  category: string;
  title: string;
  content: string;
  is_enabled: boolean;
  source: string;
  created_at: string;
  updated_at: string;
}

export const aiApi = {
  gatewayStatus() {
    return apiFetch<ApiAiGatewayStatus>("/api/v1/ai/gateway/status");
  },
  agents() {
    return apiFetch<ApiAgentDef[]>("/api/v1/ai/agents");
  },
  listConversations(workspaceId: string) {
    return apiFetch<ApiAiConversation[]>("/api/v1/ai/conversations", { workspaceId });
  },
  createConversation(workspaceId: string, payload: { title?: string; agent_key?: string; model_name?: string }) {
    return apiFetch<ApiAiConversation>("/api/v1/ai/conversations", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  renameConversation(workspaceId: string, id: string, title: string) {
    return apiFetch<ApiAiConversation>(`/api/v1/ai/conversations/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
  },
  deleteConversation(workspaceId: string, id: string) {
    return apiFetch<{ status: string }>(`/api/v1/ai/conversations/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
  listMessages(workspaceId: string, conversationId: string) {
    return apiFetch<ApiAiMessage[]>(
      `/api/v1/ai/conversations/${conversationId}/messages`,
      { workspaceId }
    );
  },
  sendMessage(workspaceId: string, conversationId: string, payload: { content: string; use_memory?: boolean }) {
    return apiFetch<{
      user_message: ApiAiMessage;
      assistant_message: ApiAiMessage;
      proposed_tool_run: ApiAiToolRun | null;
    }>(`/api/v1/ai/conversations/${conversationId}/messages`, {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listToolRuns(workspaceId: string) {
    return apiFetch<ApiAiToolRun[]>("/api/v1/ai/tool-runs", { workspaceId });
  },
  approveToolRun(workspaceId: string, runId: string) {
    return apiFetch<ApiAiToolRun>(`/api/v1/ai/tool-runs/${runId}/approve`, {
      workspaceId,
      method: "POST",
    });
  },
  rejectToolRun(workspaceId: string, runId: string) {
    return apiFetch<ApiAiToolRun>(`/api/v1/ai/tool-runs/${runId}/reject`, {
      workspaceId,
      method: "POST",
    });
  },
  listMemory(workspaceId: string) {
    return apiFetch<ApiAiMemory[]>("/api/v1/ai/memory", { workspaceId });
  },
  createMemory(workspaceId: string, payload: { category: string; title: string; content: string }) {
    return apiFetch<ApiAiMemory>("/api/v1/ai/memory", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  toggleMemory(workspaceId: string, id: string, is_enabled: boolean) {
    return apiFetch<ApiAiMemory>(`/api/v1/ai/memory/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify({ is_enabled }),
    });
  },
  deleteMemory(workspaceId: string, id: string) {
    return apiFetch<{ status: string }>(`/api/v1/ai/memory/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
};

export interface ApiAutomationWorkflow {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  category: string;
  trigger_type: string;
  schedule_cron: string | null;
  n8n_workflow_id: string | null;
  is_enabled: boolean;
  has_webhook_secret: boolean;
  last_run_at: string | null;
  created_at: string;
  generated_webhook_secret?: string | null;
}

export interface ApiAutomationExecution {
  id: string;
  workflow_id: string;
  trigger_source: string;
  status: string;
  idempotency_key: string | null;
  output_summary: string | null;
  error_message: string | null;
  started_at: string;
}

export interface ApiAutomationSummary {
  workspace_id: string;
  active_workflows: number;
  paused_workflows: number;
  failed_executions: number;
  recent_executions: ApiAutomationExecution[];
  n8n_status: string;
}

export interface ApiAutomationTemplate {
  key: string;
  category: string;
  name: string;
  trigger_type: string;
  schedule_cron: string | null;
  description: string;
}

export interface ApiIntegrationConnection {
  id?: string | null;
  provider: string;
  display_name: string;
  status: string;
  scopes?: string | null;
  last_checked_at?: string | null;
}

export const automationsApi = {
  summary(workspaceId: string) {
    return apiFetch<ApiAutomationSummary>("/api/v1/automations/summary", { workspaceId });
  },
  templates() {
    return apiFetch<ApiAutomationTemplate[]>("/api/v1/automations/templates");
  },
  listWorkflows(workspaceId: string) {
    return apiFetch<ApiAutomationWorkflow[]>("/api/v1/automations/workflows", { workspaceId });
  },
  createWorkflow(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiAutomationWorkflow>("/api/v1/automations/workflows", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  toggleWorkflow(workspaceId: string, id: string, is_enabled: boolean) {
    return apiFetch<ApiAutomationWorkflow>(`/api/v1/automations/workflows/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify({ is_enabled }),
    });
  },
  runWorkflow(workspaceId: string, id: string) {
    return apiFetch<ApiAutomationExecution>(`/api/v1/automations/workflows/${id}/run`, {
      workspaceId,
      method: "POST",
    });
  },
  listIntegrations(workspaceId: string) {
    return apiFetch<ApiIntegrationConnection[]>("/api/v1/automations/integrations", {
      workspaceId,
    });
  },
};

export interface ApiBusinessDashboard {
  workspace_id: string;
  profile: {
    id: string;
    company_name: string;
    industry: string | null;
    gstin: string | null;
    base_currency: string;
    notes: string | null;
  } | null;
  revenue_inr: string;
  expenses_inr: string;
  cash_flow_inr: string;
  active_projects_count: number;
  pending_tasks_count: number;
  assets_count: number;
  total_asset_value_inr: string;
  open_work_orders_count: number;
  maintenance_alerts: string[];
  gst_foundation_note: string;
}

export interface ApiBusinessAsset {
  id: string;
  workspace_id: string;
  name: string;
  asset_category: string;
  ownership: string;
  estimated_value: string;
  next_maintenance_date: string | null;
  location: string | null;
  status: string;
}

export interface ApiWorkOrder {
  id: string;
  title: string;
  record_type: string;
  priority: string;
  status: string;
  due_date: string | null;
  estimated_cost_inr: string;
}

export const businessApi = {
  dashboard(workspaceId: string) {
    return apiFetch<ApiBusinessDashboard>("/api/v1/business/dashboard", { workspaceId });
  },
  upsertProfile(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch("/api/v1/business/profile", {
      workspaceId,
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  listAssets(workspaceId: string) {
    return apiFetch<ApiBusinessAsset[]>("/api/v1/business/assets", { workspaceId });
  },
  createAsset(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiBusinessAsset>("/api/v1/business/assets", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listWorkOrders(workspaceId: string) {
    return apiFetch<ApiWorkOrder[]>("/api/v1/business/work-orders", { workspaceId });
  },
  createWorkOrder(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiWorkOrder>("/api/v1/business/work-orders", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateWorkOrderStatus(workspaceId: string, id: string, status: string) {
    return apiFetch(`/api/v1/business/work-orders/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },
  listVendors(workspaceId: string) {
    return apiFetch<{ id: string; name: string; category: string }[]>(
      "/api/v1/business/vendors",
      { workspaceId }
    );
  },
  createVendor(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch("/api/v1/business/vendors", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listProperties(workspaceId: string) {
    return apiFetch<{
      properties: { id: string; name: string; address: string | null; property_type: string; units_count: number }[];
      leases: { id: string; unit_label: string; tenant_name: string; monthly_rent_inr: string; status: string }[];
    }>("/api/v1/business/properties", { workspaceId });
  },
  createProperty(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch("/api/v1/business/properties", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export interface ApiKnowledgeDoc {
  id: string;
  title: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  category: string;
  processing_status: string;
  error_message: string | null;
  created_at: string;
}

export interface ApiKnowledgeCitation {
  source_type: string;
  source_id: string;
  title: string;
  chunk_index: number | null;
  excerpt: string;
}

export interface ApiCourse {
  id: string;
  title: string;
  provider_or_source: string | null;
  resource_url: string | null;
  status: string;
  progress_pct: number;
  lessons: { id: string; title: string; is_completed: boolean }[];
}

export interface ApiResearchProject {
  id: string;
  title: string;
  question: string | null;
  findings: string | null;
  status: string;
  sources: { id: string; title: string; url_or_ref: string | null; excerpt: string | null }[];
}

export const knowledgeApi = {
  listDocuments(workspaceId: string) {
    return apiFetch<ApiKnowledgeDoc[]>("/api/v1/knowledge/documents", { workspaceId });
  },
  async uploadDocument(workspaceId: string, file: File, title?: string, category = "General") {
    const fd = new FormData();
    fd.append("file", file);
    if (title) fd.append("title", title);
    fd.append("category", category);
    return apiFetch<{ id: string; title: string; chunks_count: number; processing_status: string }>(
      "/api/v1/knowledge/documents/upload",
      { workspaceId, method: "POST", body: fd }
    );
  },
  ingestText(workspaceId: string, payload: { title: string; filename: string; content: string; category?: string }) {
    return apiFetch("/api/v1/knowledge/documents/ingest-text", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  archiveDocument(workspaceId: string, id: string) {
    return apiFetch(`/api/v1/knowledge/documents/${id}`, { workspaceId, method: "DELETE" });
  },
  search(workspaceId: string, q: string) {
    return apiFetch<{ query: string; citations: ApiKnowledgeCitation[] }>(
      `/api/v1/knowledge/search?q=${encodeURIComponent(q)}`,
      { workspaceId }
    );
  },
  listCourses(workspaceId: string) {
    return apiFetch<ApiCourse[]>("/api/v1/knowledge/courses", { workspaceId });
  },
  createCourse(workspaceId: string, payload: { title: string; provider_or_source?: string }) {
    return apiFetch("/api/v1/knowledge/courses", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addLesson(workspaceId: string, courseId: string, title: string) {
    return apiFetch(`/api/v1/knowledge/courses/${courseId}/lessons`, {
      workspaceId,
      method: "POST",
      body: JSON.stringify({ title }),
    });
  },
  toggleLesson(workspaceId: string, courseId: string, lessonId: string) {
    return apiFetch(`/api/v1/knowledge/courses/${courseId}/lessons/${lessonId}`, {
      workspaceId,
      method: "PATCH",
    });
  },
  listResearch(workspaceId: string) {
    return apiFetch<ApiResearchProject[]>("/api/v1/knowledge/research", { workspaceId });
  },
  createResearch(workspaceId: string, payload: { title: string; question?: string; findings?: string }) {
    return apiFetch("/api/v1/knowledge/research", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  addResearchSource(workspaceId: string, researchId: string, payload: { title: string; url_or_ref?: string; excerpt?: string }) {
    return apiFetch(`/api/v1/knowledge/research/${researchId}/sources`, {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export interface ApiAnalyticsSummary {
  workspace_id: string;
  generated_on: string;
  week_start: string;
  productivity: {
    total_tasks: number;
    open_tasks: number;
    completed_tasks: number;
    overdue_tasks: number;
    completion_rate_pct: number;
    active_goals: number;
    avg_goal_progress_pct: number;
    active_projects: number;
    habits_count: number;
    habit_checkins_7d: number;
  };
  finance: {
    total_balance_inr: string;
    monthly_income_inr: string;
    monthly_expenses_inr: string;
    monthly_cashflow_inr: string;
    savings_rate_pct: number;
    savings_target_inr: string;
    savings_current_inr: string;
  };
  knowledge: {
    notes_count: number;
    documents_count: number;
    courses_count: number;
    avg_learning_progress_pct: number;
    research_projects_count: number;
  };
  operations_and_ai: {
    active_workflows: number;
    automation_executions: number;
    ai_tool_runs: number;
    tracked_assets: number;
    open_work_orders: number;
  };
  data_coverage: {
    has_sufficient_data: boolean;
    warnings: string[];
  };
}

export interface ApiReviewReport {
  id: string;
  workspace_id: string;
  period_type: string;
  period_start: string;
  period_end: string;
  title: string;
  summary_markdown: string;
  metrics: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ApiLifeTwin {
  id: string;
  workspace_id: string;
  weekly_focus_hours: string;
  monthly_income_target: string;
  monthly_savings_target: string;
  active_priorities_note: string | null;
  time_commitments_note: string | null;
  learning_plan_note: string | null;
  assumptions: Record<string, unknown>;
  observed_context: {
    open_tasks: number;
    active_goals: number;
    active_projects: number;
    monthly_cashflow_inr: string;
  };
  updated_at: string;
}

export interface ApiScenario {
  id: string | null;
  workspace_id: string;
  name: string;
  scenario_type: string;
  horizon_months: number;
  assumptions: Record<string, unknown>;
  results: {
    formula_summary: string;
    monthly_net: { best_case_inr: string; base_case_inr: string; downside_inr: string };
    horizon_end_balance: { best_case_inr: string; base_case_inr: string; downside_inr: string };
    base_target_reached_month: number | null;
    monthly_series: Array<{
      month: number;
      best_case_inr: string;
      base_case_inr: string;
      downside_inr: string;
    }>;
    limitations: string[];
  };
  created_at: string | null;
}

export interface ApiCommandResponse {
  intent: string;
  selected_agent: string;
  permission_tier: string;
  approval_required: boolean;
  answer_markdown: string;
  citations: Array<{ source_type: string; id?: string; label: string; detail?: string; excerpt?: string }>;
  audit_logged: boolean;
}

export interface ApiCreatorContent {
  id: string;
  workspace_id: string;
  title: string;
  platform: string;
  content_type: string;
  status: string;
  scheduled_for: string | null;
  body_markdown: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ApiSystemHealth {
  api: { status: string; version: string };
  database: { status: string; engine: string; detail: string };
  local_ai: { provider: string; status: string; models_detected: string[]; agents_registered: number };
  automation: { n8n_status: string };
  storage: { workspace_files: number; workspace_bytes: number };
  integrations_count: number;
  backup: { recommended_schedule: string; export_available: boolean; encryption_note: string };
}

export const intelligenceApi = {
  analytics(workspaceId: string) {
    return apiFetch<ApiAnalyticsSummary>("/api/v1/intelligence/analytics", { workspaceId });
  },
  listReviews(workspaceId: string) {
    return apiFetch<ApiReviewReport[]>("/api/v1/intelligence/reviews", { workspaceId });
  },
  generateReview(workspaceId: string, period_type: "weekly" | "monthly") {
    return apiFetch<ApiReviewReport>("/api/v1/intelligence/reviews/generate", {
      workspaceId,
      method: "POST",
      body: JSON.stringify({ period_type, save_draft: true }),
    });
  },
  updateReview(workspaceId: string, id: string, payload: { title?: string; summary_markdown?: string; status?: "draft" | "saved" }) {
    return apiFetch<ApiReviewReport>(`/api/v1/intelligence/reviews/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  getLifeTwin(workspaceId: string) {
    return apiFetch<ApiLifeTwin>("/api/v1/intelligence/life-twin", { workspaceId });
  },
  updateLifeTwin(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiLifeTwin>("/api/v1/intelligence/life-twin", {
      workspaceId,
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  listScenarios(workspaceId: string) {
    return apiFetch<ApiScenario[]>("/api/v1/intelligence/scenarios", { workspaceId });
  },
  runSimulator(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiScenario>("/api/v1/intelligence/simulator/run", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  command(workspaceId: string, prompt: string) {
    return apiFetch<ApiCommandResponse>("/api/v1/intelligence/command", {
      workspaceId,
      method: "POST",
      body: JSON.stringify({ prompt }),
    });
  },
  listCreatorContent(workspaceId: string) {
    return apiFetch<ApiCreatorContent[]>("/api/v1/intelligence/creator-content", { workspaceId });
  },
  createCreatorContent(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiCreatorContent>("/api/v1/intelligence/creator-content", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateCreatorContent(workspaceId: string, id: string, payload: Record<string, unknown>) {
    return apiFetch<ApiCreatorContent>(`/api/v1/intelligence/creator-content/${id}`, {
      workspaceId,
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteCreatorContent(workspaceId: string, id: string) {
    return apiFetch<{ status: string }>(`/api/v1/intelligence/creator-content/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
  systemHealth(workspaceId: string) {
    return apiFetch<ApiSystemHealth>("/api/v1/intelligence/system-health", { workspaceId });
  },
  backupExportUrl() {
    return "/api/v1/intelligence/backup-export";
  },
};

export interface ApiHobbyItem {
  id: string;
  workspace_id: string;
  title: string;
  category: string;
  platform_or_spec: string | null;
  status: string;
  hours_or_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const hobbiesApi = {
  list(workspaceId: string, category?: string) {
    const q = category ? `?category=${encodeURIComponent(category)}` : "";
    return apiFetch<ApiHobbyItem[]>(`/api/v1/hobbies${q}`, { workspaceId });
  },
  create(workspaceId: string, payload: Record<string, unknown>) {
    return apiFetch<ApiHobbyItem>("/api/v1/hobbies", {
      workspaceId,
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  remove(workspaceId: string, id: string) {
    return apiFetch<{ status: string }>(`/api/v1/hobbies/${id}`, {
      workspaceId,
      method: "DELETE",
    });
  },
};

export interface ApiSubProfile {
  id: string;
  display_name: string;
  avatar_color: string;
  profile_role: string;
  is_primary: boolean;
  has_pin: boolean;
  created_at: string;
}

export const profilesApi = {
  list() {
    return apiFetch<{ active_profile_id: string | null; profiles: ApiSubProfile[] }>(
      "/api/v1/profiles"
    );
  },
  create(payload: {
    display_name: string;
    avatar_color: string;
    profile_role: "secondary" | "restricted";
    pin?: string;
  }) {
    return apiFetch<ApiSubProfile>("/api/v1/profiles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  select(profileId: string, pin?: string) {
    return apiFetch<ApiSubProfile>(`/api/v1/profiles/${profileId}/select`, {
      method: "POST",
      body: JSON.stringify({ pin: pin || null }),
    });
  },
  remove(profileId: string) {
    return apiFetch<{ status: string }>(`/api/v1/profiles/${profileId}`, {
      method: "DELETE",
    });
  },
};
