"""Stage 7 Pydantic schemas for automation workflows, executions, and integrations."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class WorkflowCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    description: str | None = None
    category: Literal["personal", "business", "knowledge", "ai"] = "personal"
    trigger_type: Literal["manual", "schedule", "webhook"] = "manual"
    schedule_cron: str | None = Field(default=None, max_length=64)
    n8n_workflow_id: str | None = Field(default=None, max_length=100)
    is_enabled: bool = True


class WorkflowUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = None
    trigger_type: Literal["manual", "schedule", "webhook"] | None = None
    schedule_cron: str | None = Field(default=None, max_length=64)
    is_enabled: bool | None = None


class WorkflowOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    description: str | None
    category: str
    trigger_type: str
    schedule_cron: str | None
    n8n_workflow_id: str | None
    is_enabled: bool
    has_webhook_secret: bool
    last_run_at: datetime | None
    created_at: datetime


class WorkflowCreateWithSecretOut(WorkflowOut):
    """Returns generated webhook secret once at creation time only."""

    generated_webhook_secret: str | None = None


class ExecutionOut(BaseModel):
    id: uuid.UUID
    workflow_id: uuid.UUID
    trigger_source: str
    status: str
    idempotency_key: str | None
    output_summary: str | None
    error_message: str | None
    started_at: datetime
    finished_at: datetime | None


class AutomationSummaryOut(BaseModel):
    workspace_id: uuid.UUID
    active_workflows: int
    paused_workflows: int
    failed_executions: int
    recent_executions: list[ExecutionOut]
    n8n_status: str


class IntegrationConfigure(BaseModel):
    provider: Literal[
        "google_calendar",
        "google_drive",
        "gmail",
        "github",
        "notion",
        "telegram",
        "discord",
        "n8n",
    ]
    display_name: str = Field(min_length=1, max_length=120)
    scopes: str | None = Field(default=None, max_length=255)


class IntegrationOut(BaseModel):
    id: uuid.UUID | None = None
    provider: str
    display_name: str
    status: str
    scopes: str | None = None
    last_checked_at: datetime | None = None
