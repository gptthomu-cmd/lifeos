"""Notification, preference, and audit log schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel


class NotificationOut(BaseModel):
    """In-app notification payload."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    category: str
    title: str
    message: str
    link: str | None
    is_read: bool
    created_at: datetime


class NotificationPreferenceOut(BaseModel):
    """User notification preferences for a workspace."""

    task_deadlines: bool
    overdue_tasks: bool
    calendar_events: bool
    goal_milestones: bool
    habit_reminders: bool
    project_deadlines: bool


class NotificationPreferenceUpdate(BaseModel):
    """Partial update for workspace notification preferences."""

    task_deadlines: bool | None = None
    overdue_tasks: bool | None = None
    calendar_events: bool | None = None
    goal_milestones: bool | None = None
    habit_reminders: bool | None = None
    project_deadlines: bool | None = None


class AuditLogOut(BaseModel):
    """Audit log entry returned to authorized workspace owners/admins."""

    id: uuid.UUID
    workspace_id: uuid.UUID | None
    user_id: uuid.UUID | None
    action: str
    resource_type: str
    resource_id: str | None
    detail: str | None
    created_at: datetime
