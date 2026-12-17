"use client";

import * as React from "react";
import {
  authApi,
  fetchHealthStatus,
  type ApiUser,
  type ApiWorkspace,
  type AuthResponse,
  type HealthPayload,
} from "@/lib/api";

export type WorkspaceId = "personal" | "business";
export type QuickCreateKind =
  | "task"
  | "project"
  | "goal"
  | "habit"
  | "event"
  | "note"
  | "transaction"
  | "idea";

export interface PrototypeTask {
  id: string;
  workspace: WorkspaceId;
  title: string;
  priority: "low" | "medium" | "high";
  dueDate: string;
  completed: boolean;
  category: string;
  createdAt: string;
}

export interface PrototypeProject {
  id: string;
  workspace: WorkspaceId;
  name: string;
  status: "planning" | "active" | "on_hold";
  priority: "low" | "medium" | "high";
  progress: number;
  dueDate: string;
  description: string;
}

export interface PrototypeGoal {
  id: string;
  workspace: WorkspaceId;
  title: string;
  horizon: "short" | "medium" | "long";
  targetDate: string;
  progress: number;
  milestoneSummary: string;
}

export interface PrototypeHabit {
  id: string;
  workspace: WorkspaceId;
  name: string;
  cadence: "daily" | "weekly";
  completedToday: boolean;
  streakCount: number;
}

export interface PrototypeEvent {
  id: string;
  workspace: WorkspaceId;
  title: string;
  date: string;
  time: string;
  category: string;
}

export interface PrototypeNote {
  id: string;
  workspace: WorkspaceId;
  title: string;
  category: string;
  content: string;
  updatedAt: string;
}

export interface PrototypeTransaction {
  id: string;
  workspace: WorkspaceId;
  description: string;
  type: "income" | "expense";
  amountInr: number;
  category: string;
  date: string;
}

interface BackendState {
  status: "checking" | "connected" | "error";
  payload: HealthPayload | null;
  error: string | null;
}

interface AppStateContextValue {
  authLoading: boolean;
  authUser: ApiUser | null;
  authorizedWorkspaces: ApiWorkspace[];
  activeWorkspaceRecord: ApiWorkspace | null;
  activeWorkspaceId: string | null;
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (workspace: WorkspaceId) => void;
  selectWorkspaceById: (workspaceId: string) => void;
  applyAuthSession: (auth: AuthResponse) => void;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickCreateKind: QuickCreateKind | null;
  openQuickCreate: (kind: QuickCreateKind) => void;
  closeQuickCreate: () => void;
  backend: BackendState;
  recheckBackend: () => Promise<void>;
  dataVersion: number;
  notifyDataChanged: () => void;
  tasks: PrototypeTask[];
  projects: PrototypeProject[];
  goals: PrototypeGoal[];
  habits: PrototypeHabit[];
  events: PrototypeEvent[];
  notes: PrototypeNote[];
  transactions: PrototypeTransaction[];
  addTask: (input: Omit<PrototypeTask, "id" | "workspace" | "completed" | "createdAt">) => void;
  toggleTask: (id: string) => void;
  addProject: (input: Omit<PrototypeProject, "id" | "workspace">) => void;
  addGoal: (input: Omit<PrototypeGoal, "id" | "workspace">) => void;
  addHabit: (input: Omit<PrototypeHabit, "id" | "workspace" | "completedToday" | "streakCount">) => void;
  toggleHabitToday: (id: string) => void;
  addEvent: (input: Omit<PrototypeEvent, "id" | "workspace">) => void;
  addNote: (input: Omit<PrototypeNote, "id" | "workspace" | "updatedAt">) => void;
  addTransaction: (input: Omit<PrototypeTransaction, "id" | "workspace">) => void;
}

const AppStateContext = React.createContext<AppStateContextValue | null>(null);

const UI_PREF_WORKSPACE_KEY = "thomu.ui.activeWorkspace";
const UI_PREF_WORKSPACE_UUID_KEY = "thomu.ui.activeWorkspaceId";
const UI_PREF_SIDEBAR_KEY = "thomu.ui.sidebarCollapsed";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = React.useState(true);
  const [authUser, setAuthUser] = React.useState<ApiUser | null>(null);
  const [authorizedWorkspaces, setAuthorizedWorkspaces] = React.useState<ApiWorkspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = React.useState<string | null>(null);

  const [activeWorkspace, setActiveWorkspaceState] =
    React.useState<WorkspaceId>("personal");
  const [sidebarCollapsed, setSidebarCollapsedState] = React.useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [quickCreateKind, setQuickCreateKind] =
    React.useState<QuickCreateKind | null>(null);

  const [backend, setBackend] = React.useState<BackendState>({
    status: "checking",
    payload: null,
    error: null,
  });
  const [dataVersion, setDataVersion] = React.useState(0);
  const notifyDataChanged = React.useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const [allTasks, setAllTasks] = React.useState<PrototypeTask[]>([]);
  const [allProjects, setAllProjects] = React.useState<PrototypeProject[]>([]);
  const [allGoals, setAllGoals] = React.useState<PrototypeGoal[]>([]);
  const [allHabits, setAllHabits] = React.useState<PrototypeHabit[]>([]);
  const [allEvents, setAllEvents] = React.useState<PrototypeEvent[]>([]);
  const [allNotes, setAllNotes] = React.useState<PrototypeNote[]>([]);
  const [allTransactions, setAllTransactions] = React.useState<PrototypeTransaction[]>([]);

  const applyAuthSession = React.useCallback((auth: AuthResponse) => {
    setAuthUser(auth.user);
    setAuthorizedWorkspaces(auth.workspaces);
    let savedId: string | null = null;
    try {
      savedId = window.localStorage.getItem(UI_PREF_WORKSPACE_UUID_KEY);
    } catch {
      savedId = null;
    }
    const matched =
      auth.workspaces.find((w) => w.id === savedId) ?? auth.workspaces[0] ?? null;
    if (matched) {
      setSelectedWorkspaceId(matched.id);
      const kind: WorkspaceId =
        matched.workspace_type === "business" ? "business" : "personal";
      setActiveWorkspaceState(kind);
    }
  }, []);

  const refreshAuth = React.useCallback(async () => {
    setAuthLoading(true);
    try {
      const me = await authApi.me();
      applyAuthSession(me);
    } catch {
      setAuthUser(null);
      setAuthorizedWorkspaces([]);
      setSelectedWorkspaceId(null);
    } finally {
      setAuthLoading(false);
    }
  }, [applyAuthSession]);

  const signOut = React.useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore if already expired
    } finally {
      setAuthUser(null);
      setAuthorizedWorkspaces([]);
      setSelectedWorkspaceId(null);
    }
  }, []);

  React.useEffect(() => {
    try {
      const savedWorkspace = window.localStorage.getItem(UI_PREF_WORKSPACE_KEY);
      if (savedWorkspace === "personal" || savedWorkspace === "business") {
        setActiveWorkspaceState(savedWorkspace);
      }
      const savedCollapsed = window.localStorage.getItem(UI_PREF_SIDEBAR_KEY);
      if (savedCollapsed === "true") {
        setSidebarCollapsedState(true);
      }
    } catch {
      // Ignore storage access errors
    }
    void refreshAuth();
  }, [refreshAuth]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const recheckBackend = React.useCallback(async () => {
    setBackend((prev) => ({ ...prev, status: "checking", error: null }));
    try {
      const payload = await fetchHealthStatus();
      setBackend({ status: "connected", payload, error: null });
    } catch (err) {
      setBackend({
        status: "error",
        payload: null,
        error: err instanceof Error ? err.message : "Backend unavailable",
      });
    }
  }, []);

  React.useEffect(() => {
    void recheckBackend();
  }, [recheckBackend]);

  const selectWorkspaceById = React.useCallback(
    (workspaceId: string) => {
      const found = authorizedWorkspaces.find((w) => w.id === workspaceId);
      if (!found) return;
      setSelectedWorkspaceId(found.id);
      const kind: WorkspaceId =
        found.workspace_type === "business" ? "business" : "personal";
      setActiveWorkspaceState(kind);
      try {
        window.localStorage.setItem(UI_PREF_WORKSPACE_UUID_KEY, found.id);
        window.localStorage.setItem(UI_PREF_WORKSPACE_KEY, kind);
      } catch {
        // ignore
      }
    },
    [authorizedWorkspaces]
  );

  const setActiveWorkspace = React.useCallback(
    (workspace: WorkspaceId) => {
      setActiveWorkspaceState(workspace);
      const matched = authorizedWorkspaces.find(
        (w) => w.workspace_type === workspace
      );
      if (matched) {
        setSelectedWorkspaceId(matched.id);
        try {
          window.localStorage.setItem(UI_PREF_WORKSPACE_UUID_KEY, matched.id);
        } catch {
          // ignore
        }
      }
      try {
        window.localStorage.setItem(UI_PREF_WORKSPACE_KEY, workspace);
      } catch {
        // ignore
      }
    },
    [authorizedWorkspaces]
  );

  const setSidebarCollapsed = React.useCallback((collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    try {
      window.localStorage.setItem(UI_PREF_SIDEBAR_KEY, String(collapsed));
    } catch {
      // ignore
    }
  }, []);

  const toggleSidebarCollapsed = React.useCallback(() => {
    setSidebarCollapsed(!sidebarCollapsed);
  }, [sidebarCollapsed, setSidebarCollapsed]);

  const openQuickCreate = React.useCallback((kind: QuickCreateKind) => {
    setQuickCreateKind(kind);
  }, []);

  const closeQuickCreate = React.useCallback(() => {
    setQuickCreateKind(null);
  }, []);

  const addTask = React.useCallback(
    (input: Omit<PrototypeTask, "id" | "workspace" | "completed" | "createdAt">) => {
      setAllTasks((prev) => [
        {
          ...input,
          id: makeId("task"),
          workspace: activeWorkspace,
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const toggleTask = React.useCallback((id: string) => {
    setAllTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }, []);

  const addProject = React.useCallback(
    (input: Omit<PrototypeProject, "id" | "workspace">) => {
      setAllProjects((prev) => [
        { ...input, id: makeId("proj"), workspace: activeWorkspace },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const addGoal = React.useCallback(
    (input: Omit<PrototypeGoal, "id" | "workspace">) => {
      setAllGoals((prev) => [
        { ...input, id: makeId("goal"), workspace: activeWorkspace },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const addHabit = React.useCallback(
    (
      input: Omit<
        PrototypeHabit,
        "id" | "workspace" | "completedToday" | "streakCount"
      >
    ) => {
      setAllHabits((prev) => [
        {
          ...input,
          id: makeId("habit"),
          workspace: activeWorkspace,
          completedToday: false,
          streakCount: 0,
        },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const toggleHabitToday = React.useCallback((id: string) => {
    setAllHabits((prev) =>
      prev.map((habit) => {
        if (habit.id !== id) return habit;
        const nextCompleted = !habit.completedToday;
        return {
          ...habit,
          completedToday: nextCompleted,
          streakCount: nextCompleted
            ? habit.streakCount + 1
            : Math.max(0, habit.streakCount - 1),
        };
      })
    );
  }, []);

  const addEvent = React.useCallback(
    (input: Omit<PrototypeEvent, "id" | "workspace">) => {
      setAllEvents((prev) => [
        { ...input, id: makeId("evt"), workspace: activeWorkspace },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const addNote = React.useCallback(
    (input: Omit<PrototypeNote, "id" | "workspace" | "updatedAt">) => {
      setAllNotes((prev) => [
        {
          ...input,
          id: makeId("note"),
          workspace: activeWorkspace,
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const addTransaction = React.useCallback(
    (input: Omit<PrototypeTransaction, "id" | "workspace">) => {
      setAllTransactions((prev) => [
        { ...input, id: makeId("txn"), workspace: activeWorkspace },
        ...prev,
      ]);
    },
    [activeWorkspace]
  );

  const activeWorkspaceRecord = React.useMemo(
    () => authorizedWorkspaces.find((w) => w.id === selectedWorkspaceId) ?? null,
    [authorizedWorkspaces, selectedWorkspaceId]
  );

  const value = React.useMemo<AppStateContextValue>(
    () => ({
      authLoading,
      authUser,
      authorizedWorkspaces,
      activeWorkspaceRecord,
      activeWorkspaceId: activeWorkspaceRecord?.id ?? null,
      activeWorkspace,
      setActiveWorkspace,
      selectWorkspaceById,
      applyAuthSession,
      refreshAuth,
      signOut,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      searchOpen,
      setSearchOpen,
      quickCreateKind,
      openQuickCreate,
      closeQuickCreate,
      backend,
      recheckBackend,
      dataVersion,
      notifyDataChanged,
      tasks: allTasks.filter((t) => t.workspace === activeWorkspace),
      projects: allProjects.filter((p) => p.workspace === activeWorkspace),
      goals: allGoals.filter((g) => g.workspace === activeWorkspace),
      habits: allHabits.filter((h) => h.workspace === activeWorkspace),
      events: allEvents.filter((e) => e.workspace === activeWorkspace),
      notes: allNotes.filter((n) => n.workspace === activeWorkspace),
      transactions: allTransactions.filter((tx) => tx.workspace === activeWorkspace),
      addTask,
      toggleTask,
      addProject,
      addGoal,
      addHabit,
      toggleHabitToday,
      addEvent,
      addNote,
      addTransaction,
    }),
    [
      authLoading,
      authUser,
      authorizedWorkspaces,
      activeWorkspaceRecord,
      activeWorkspace,
      setActiveWorkspace,
      selectWorkspaceById,
      applyAuthSession,
      refreshAuth,
      signOut,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      searchOpen,
      setSearchOpen,
      quickCreateKind,
      openQuickCreate,
      closeQuickCreate,
      backend,
      recheckBackend,
      dataVersion,
      notifyDataChanged,
      allTasks,
      allProjects,
      allGoals,
      allHabits,
      allEvents,
      allNotes,
      allTransactions,
      addTask,
      toggleTask,
      addProject,
      addGoal,
      addHabit,
      toggleHabitToday,
      addEvent,
      addNote,
      addTransaction,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = React.useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return ctx;
}
