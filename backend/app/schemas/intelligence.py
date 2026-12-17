"""Pydantic schemas for Stage 10 intelligence, analytics, twin, simulator, command, and creator OS."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field


class ReviewGenerateRequest(BaseModel):
    period_type: str = Field(default="weekly", pattern="^(weekly|monthly)$")
    save_draft: bool = True


class ReviewUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=220)
    summary_markdown: str | None = None
    status: str | None = Field(default=None, pattern="^(draft|saved)$")


class ReviewReportResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    period_type: str
    period_start: date
    period_end: date
    title: str
    summary_markdown: str
    metrics: dict[str, Any]
    status: str
    created_at: datetime
    updated_at: datetime


class LifeTwinUpdateRequest(BaseModel):
    weekly_focus_hours: Decimal = Field(default=Decimal("35.00"), ge=0, le=168)
    monthly_income_target: Decimal = Field(default=Decimal("0.00"), ge=0)
    monthly_savings_target: Decimal = Field(default=Decimal("0.00"), ge=0)
    active_priorities_note: str | None = None
    time_commitments_note: str | None = None
    learning_plan_note: str | None = None
    assumptions: dict[str, Any] = Field(default_factory=dict)


class LifeTwinResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    weekly_focus_hours: str
    monthly_income_target: str
    monthly_savings_target: str
    active_priorities_note: str | None
    time_commitments_note: str | None
    learning_plan_note: str | None
    assumptions: dict[str, Any]
    observed_context: dict[str, Any]
    updated_at: datetime


class SimulatorRunRequest(BaseModel):
    name: str = Field(min_length=1, max_length=180)
    scenario_type: str = Field(
        default="savings_projection",
        pattern="^(savings_projection|budget_change|goal_timeline|business_runway)$",
    )
    horizon_months: int = Field(default=12, ge=1, le=60)
    starting_balance_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    monthly_income_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    monthly_expense_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    monthly_contribution_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    best_case_growth_pct: Decimal = Field(default=Decimal("10.00"), ge=-50, le=100)
    downside_shock_pct: Decimal = Field(default=Decimal("20.00"), ge=0, le=90)
    target_amount_inr: Decimal | None = Field(default=None, ge=0)
    save_scenario: bool = True


class ScenarioResponse(BaseModel):
    id: uuid.UUID | None
    workspace_id: uuid.UUID
    name: str
    scenario_type: str
    horizon_months: int
    assumptions: dict[str, Any]
    results: dict[str, Any]
    created_at: datetime | None


class CommandRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)


class CommandResponse(BaseModel):
    intent: str
    selected_agent: str
    permission_tier: str
    approval_required: bool
    answer_markdown: str
    citations: list[dict[str, Any]]
    audit_logged: bool


class CreatorContentCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=220)
    platform: str = Field(default="youtube", max_length=48)
    content_type: str = Field(default="idea", pattern="^(idea|script|draft)$")
    status: str = Field(default="idea", pattern="^(idea|drafting|scheduled|published_manual)$")
    scheduled_for: date | None = None
    body_markdown: str = ""
    tags: list[str] = Field(default_factory=list)


class CreatorContentUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=220)
    platform: str | None = Field(default=None, max_length=48)
    content_type: str | None = Field(default=None, pattern="^(idea|script|draft)$")
    status: str | None = Field(default=None, pattern="^(idea|drafting|scheduled|published_manual)$")
    scheduled_for: date | None = None
    body_markdown: str | None = None


class CreatorContentResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    title: str
    platform: str
    content_type: str
    status: str
    scheduled_for: date | None
    body_markdown: str
    tags: list[str]
    created_at: datetime
    updated_at: datetime
