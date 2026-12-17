"""Stage 10 advanced intelligence models: reviews, Digital Life Twin, scenarios, Creator OS, analytics."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, new_uuid, utc_now


class ReviewReport(Base, TimestampMixin):
    """Editable weekly or monthly review draft/report generated from workspace DB metrics."""

    __tablename__ = "review_reports"
    __table_args__ = (Index("ix_reviews_ws_period", "workspace_id", "period_type", "period_start"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=False
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    period_type: Mapped[str] = mapped_column(String(24), default="weekly", nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    summary_markdown: Mapped[str] = mapped_column(Text, default="", nullable=False)
    metrics_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="draft", nullable=False)


class DigitalLifeTwin(Base, TimestampMixin):
    """Transparent, user-editable model of goals, time commitments, and financial targets."""

    __tablename__ = "digital_life_twins"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    updated_by_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    weekly_focus_hours: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), default=Decimal("35.00"), nullable=False
    )
    monthly_income_target: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), default=Decimal("0.00"), nullable=False
    )
    monthly_savings_target: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), default=Decimal("0.00"), nullable=False
    )
    active_priorities_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    time_commitments_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    learning_plan_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    assumptions_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)


class ScenarioSimulation(Base):
    """Saved scenario projection with Best/Base/Downside bands and explicit limitations."""

    __tablename__ = "scenarios"
    __table_args__ = (Index("ix_scenarios_ws_created", "workspace_id", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=False
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    scenario_type: Mapped[str] = mapped_column(String(48), default="savings_projection", nullable=False)
    horizon_months: Mapped[int] = mapped_column(Integer, default=12, nullable=False)
    assumptions_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    results_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )


class CreatorContent(Base, TimestampMixin):
    """Creator OS editorial item (ideas, scripts, drafts; never auto-published)."""

    __tablename__ = "creator_content"
    __table_args__ = (Index("ix_creator_ws_status", "workspace_id", "status"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=False
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    platform: Mapped[str] = mapped_column(String(48), default="youtube", nullable=False)
    content_type: Mapped[str] = mapped_column(String(32), default="idea", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="idea", nullable=False)
    scheduled_for: Mapped[date | None] = mapped_column(Date, nullable=True)
    body_markdown: Mapped[str] = mapped_column(Text, default="", nullable=False)
    tags_csv: Mapped[str | None] = mapped_column(String(300), nullable=True)


class AnalyticsSnapshot(Base):
    """Point-in-time analytics snapshot stored per workspace for trend inspection."""

    __tablename__ = "analytics_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), index=True, nullable=False
    )
    snapshot_date: Mapped[date] = mapped_column(Date, nullable=False)
    data_coverage_note: Mapped[str] = mapped_column(String(300), nullable=False)
    metrics_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )
