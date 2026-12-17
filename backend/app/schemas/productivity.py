"""Pydantic schemas for Stage 4 productivity and knowledge modules."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field

TaskStatus = Literal[
    "inbox", "not_started", "in_progress", "waiting", "completed", "cancelled"
]
PriorityLevel = Literal["low", "medium", "high", "urgent"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    description: str | None = None
    status: TaskStatus = "not_started"
    priority: PriorityLevel = "medium"
    due_date: date | None = None
    start_date: date | None = None
    scheduled_at: datetime | None = None
    assigned_user_id: uuid.UUID | None = None
    project_id: uuid.UUID | None = None
    goal_id: uuid.UUID | None = None
    parent_task_id: uuid.UUID | None = None
    estimated_minutes: int | None = Field(default=None, ge=1, le=10080)
    actual_minutes: int | None = Field(default=None, ge=0, le=10080)
    recurrence_rule: str | None = Field(default=None, max_length=64)
    tags: list[str] = Field(default_factory=list)
    depends_on_task_ids: list[uuid.UUID] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    description: str | None = None
    status: TaskStatus | None = None
    priority: PriorityLevel | None = None
    due_date: date | None = None
    start_date: date | None = None
    scheduled_at: datetime | None = None
    assigned_user_id: uuid.UUID | None = None
    project_id: uuid.UUID | None = None
    goal_id: uuid.UUID | None = None
    parent_task_id: uuid.UUID | None = None
    estimated_minutes: int | None = Field(default=None, ge=1, le=10080)
    actual_minutes: int | None = Field(default=None, ge=0, le=10080)
    recurrence_rule: str | None = Field(default=None, max_length=64)
    tags: list[str] | None = None
    depends_on_task_ids: list[uuid.UUID] | None = None
    archived: bool | None = None


class TaskBulkUpdate(BaseModel):
    task_ids: list[uuid.UUID] = Field(min_length=1, max_length=100)
    status: TaskStatus | None = None
    priority: PriorityLevel | None = None


class TaskOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    created_by_id: uuid.UUID
    assigned_user_id: uuid.UUID | None
    project_id: uuid.UUID | None
    goal_id: uuid.UUID | None
    parent_task_id: uuid.UUID | None
    title: str
    description: str | None
    status: str
    priority: str
    due_date: date | None
    start_date: date | None
    scheduled_at: datetime | None
    completed_at: datetime | None
    estimated_minutes: int | None
    actual_minutes: int | None
    recurrence_rule: str | None
    tags: list[str]
    depends_on_task_ids: list[uuid.UUID]
    subtask_count: int = 0
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime


GoalCategory = Literal[
    "personal",
    "financial",
    "business",
    "career",
    "learning",
    "health_fitness",
    "technology",
    "creative",
]
GoalStatus = Literal["planned", "active", "on_hold", "completed", "cancelled"]
GoalMeasurementType = Literal["percentage", "numeric", "milestone"]


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    category: GoalCategory = "personal"
    start_date: date | None = None
    target_date: date | None = None
    status: GoalStatus = "active"
    priority: PriorityLevel = "medium"
    progress: int = Field(default=0, ge=0, le=100)
    measurement_type: GoalMeasurementType = "percentage"
    target_value: Decimal = Field(default=Decimal("100.00"), ge=Decimal("0"))
    current_value: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    unit: str | None = Field(default=None, max_length=32)


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    category: GoalCategory | None = None
    start_date: date | None = None
    target_date: date | None = None
    status: GoalStatus | None = None
    priority: PriorityLevel | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    measurement_type: GoalMeasurementType | None = None
    target_value: Decimal | None = Field(default=None, ge=Decimal("0"))
    current_value: Decimal | None = Field(default=None, ge=Decimal("0"))
    unit: str | None = Field(default=None, max_length=32)
    archived: bool | None = None


class MilestoneCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    target_date: date | None = None
    position: int = Field(default=0, ge=0)


class MilestoneUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    target_date: date | None = None
    is_completed: bool | None = None
    position: int | None = Field(default=None, ge=0)


class MilestoneOut(BaseModel):
    id: uuid.UUID
    goal_id: uuid.UUID
    title: str
    target_date: date | None
    is_completed: bool
    completed_at: datetime | None
    position: int
    created_at: datetime


class GoalOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    owner_id: uuid.UUID
    title: str
    description: str | None
    category: str
    start_date: date | None
    target_date: date | None
    status: str
    priority: str
    progress: int
    measurement_type: str
    target_value: Decimal
    current_value: Decimal
    unit: str | None
    completed_at: datetime | None
    archived_at: datetime | None
    milestone_count: int = 0
    completed_milestone_count: int = 0
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


HabitCategory = Literal[
    "productivity",
    "learning",
    "fitness",
    "personal_development",
    "finance",
    "creativity",
    "lifestyle",
]
HabitFrequency = Literal["daily", "weekly", "custom"]


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    description: str | None = None
    category: HabitCategory = "productivity"
    frequency: HabitFrequency = "daily"
    schedule_days: str | None = Field(default=None, max_length=64)
    start_date: date | None = None
    target_per_period: int = Field(default=1, ge=1, le=50)
    reminder_time: str | None = Field(default=None, max_length=16)


class HabitUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = None
    category: HabitCategory | None = None
    frequency: HabitFrequency | None = None
    schedule_days: str | None = Field(default=None, max_length=64)
    target_per_period: int | None = Field(default=None, ge=1, le=50)
    reminder_time: str | None = Field(default=None, max_length=16)
    is_active: bool | None = None
    archived: bool | None = None


class HabitCheckInCreate(BaseModel):
    log_date: date | None = None
    completed: bool = True
    count: int = Field(default=1, ge=0, le=50)
    notes: str | None = Field(default=None, max_length=300)
    corrected_reason: str | None = Field(default=None, max_length=200)
    allow_update: bool = False


class HabitLogOut(BaseModel):
    id: uuid.UUID
    habit_id: uuid.UUID
    log_date: date
    completed: bool
    count: int
    notes: str | None
    corrected_reason: str | None
    created_at: datetime
    updated_at: datetime


class HabitOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    description: str | None
    category: str
    frequency: str
    schedule_days: str | None
    start_date: date
    target_per_period: int
    reminder_time: str | None
    is_active: bool
    current_streak: int = 0
    longest_streak: int = 0
    completed_today: bool = False
    weekly_completions: int = 0
    archived_at: datetime | None
    created_at: datetime


class HabitHistoryOut(BaseModel):
    habit: HabitOut
    logs: list[HabitLogOut]
    heatmap_30d: list[dict[str, object]]
    monthly_completion_rate: int


class CalendarEventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    start_at: datetime
    end_at: datetime
    all_day: bool = False
    location: str | None = Field(default=None, max_length=200)
    category: str = Field(default="schedule", max_length=64)
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    related_task_id: uuid.UUID | None = None
    related_project_id: uuid.UUID | None = None
    reminder_minutes: list[int] = Field(default_factory=lambda: [15])


class CalendarEventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    start_at: datetime | None = None
    end_at: datetime | None = None
    all_day: bool | None = None
    location: str | None = Field(default=None, max_length=200)
    category: str | None = Field(default=None, max_length=64)
    timezone: str | None = Field(default=None, max_length=64)
    related_task_id: uuid.UUID | None = None
    related_project_id: uuid.UUID | None = None
    archived: bool | None = None


class CalendarEventOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    title: str
    description: str | None
    start_at: datetime
    end_at: datetime
    all_day: bool
    location: str | None
    category: str
    timezone: str
    related_task_id: uuid.UUID | None
    related_project_id: uuid.UUID | None
    reminder_minutes: list[int] = Field(default_factory=list)
    conflicts: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


NoteType = Literal["note", "idea", "meeting", "reference"]


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    content: str = ""
    note_type: NoteType = "note"
    is_pinned: bool = False
    related_project_id: uuid.UUID | None = None
    related_goal_id: uuid.UUID | None = None
    tags: list[str] = Field(default_factory=list)


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    content: str | None = None
    note_type: NoteType | None = None
    is_pinned: bool | None = None
    related_project_id: uuid.UUID | None = None
    related_goal_id: uuid.UUID | None = None
    tags: list[str] | None = None
    archived: bool | None = None


class NoteOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    author_id: uuid.UUID
    title: str
    content: str
    note_type: str
    is_pinned: bool
    related_project_id: uuid.UUID | None
    related_goal_id: uuid.UUID | None
    tags: list[str]
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime


class JournalCreate(BaseModel):
    entry_date: date | None = None
    title: str | None = Field(default=None, max_length=200)
    content: str = Field(min_length=1)
    mood: str | None = Field(default=None, max_length=48)


class JournalUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    content: str | None = Field(default=None, min_length=1)
    mood: str | None = Field(default=None, max_length=48)
    archived: bool | None = None


class JournalOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    user_id: uuid.UUID
    entry_date: date
    title: str | None
    content: str
    mood: str | None
    is_private: bool
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime


ProjectStatus = Literal["planning", "active", "on_hold", "completed", "cancelled"]


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    status: ProjectStatus = "active"
    priority: PriorityLevel = "medium"
    start_date: date | None = None
    deadline: date | None = None
    progress: int = Field(default=0, ge=0, le=100)
    manual_progress: bool = False
    category: str = Field(default="General", max_length=64)
    tags: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    status: ProjectStatus | None = None
    priority: PriorityLevel | None = None
    start_date: date | None = None
    deadline: date | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    manual_progress: bool | None = None
    category: str | None = Field(default=None, max_length=64)
    tags: list[str] | None = None
    archived: bool | None = None


class ProjectOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    owner_id: uuid.UUID
    title: str
    description: str | None
    status: str
    priority: str
    start_date: date | None
    deadline: date | None
    progress: int
    manual_progress: bool
    category: str
    tags: list[str]
    total_tasks: int = 0
    completed_tasks: int = 0
    archived_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ProjectActivityOut(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    action: str
    summary: str
    created_at: datetime


class DashboardSummaryOut(BaseModel):
    workspace_id: uuid.UUID
    today_date: date
    tasks_today_count: int
    completed_tasks_count: int
    overdue_tasks_count: int
    active_projects_count: int
    active_goals_count: int
    avg_goal_progress: int
    upcoming_events_count: int
    habits_total_count: int
    habits_completed_today_count: int
    recent_notes_count: int
    weekly_completed_tasks: int
    recent_tasks: list[TaskOut]
    recent_projects: list[ProjectOut]
    recent_goals: list[GoalOut]
    upcoming_events: list[CalendarEventOut]
    recent_notes: list[NoteOut]
