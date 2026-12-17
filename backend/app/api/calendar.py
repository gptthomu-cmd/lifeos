"""Calendar and scheduling endpoints with UTC storage, Asia/Kolkata default, and conflict detection."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.productivity import CalendarEvent, EventReminder, Project, Task
from app.schemas.productivity import (
    CalendarEventCreate,
    CalendarEventOut,
    CalendarEventUpdate,
)
from app.services.productivity import detect_calendar_conflicts

router = APIRouter(prefix="/calendar", tags=["calendar"])


def _to_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _serialize_event(
    db: Session, ev: CalendarEvent, *, conflicts: list[str] | None = None
) -> CalendarEventOut:
    reminders = list(
        db.scalars(
            select(EventReminder.minutes_before)
            .where(EventReminder.event_id == ev.id)
            .order_by(EventReminder.minutes_before.asc())
        )
    )
    return CalendarEventOut(
        id=ev.id,
        workspace_id=ev.workspace_id,
        title=ev.title,
        description=ev.description,
        start_at=ev.start_at,
        end_at=ev.end_at,
        all_day=ev.all_day,
        location=ev.location,
        category=ev.category,
        timezone=ev.timezone,
        related_task_id=ev.related_task_id,
        related_project_id=ev.related_project_id,
        reminder_minutes=reminders,
        conflicts=conflicts or [],
        created_at=ev.created_at,
        updated_at=ev.updated_at,
    )


@router.get("/events", response_model=list[CalendarEventOut])
def list_calendar_events(
    start_from: datetime | None = Query(default=None),
    end_to: datetime | None = Query(default=None),
    category: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=300),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[CalendarEventOut]:
    stmt = select(CalendarEvent).where(
        CalendarEvent.workspace_id == ctx.workspace.id,
        CalendarEvent.archived_at.is_(None),
    )
    if start_from:
        stmt = stmt.where(CalendarEvent.end_at >= _to_utc(start_from))
    if end_to:
        stmt = stmt.where(CalendarEvent.start_at <= _to_utc(end_to))
    if category:
        stmt = stmt.where(CalendarEvent.category == category)

    rows = db.scalars(
        stmt.order_by(CalendarEvent.start_at.asc()).offset(offset).limit(limit)
    ).all()
    return [_serialize_event(db, row) for row in rows]


@router.post("/events", response_model=CalendarEventOut, status_code=status.HTTP_201_CREATED)
def create_calendar_event(
    payload: CalendarEventCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CalendarEventOut:
    start_utc = _to_utc(payload.start_at)
    end_utc = _to_utc(payload.end_at)
    if end_utc < start_utc:
        raise HTTPException(
            status_code=400, detail="Event end timestamp must be after start timestamp."
        )

    if payload.related_task_id:
        task = db.scalar(
            select(Task).where(
                Task.id == payload.related_task_id,
                Task.workspace_id == ctx.workspace.id,
            )
        )
        if not task:
            raise HTTPException(status_code=404, detail="Related task not found in workspace.")
    if payload.related_project_id:
        proj = db.scalar(
            select(Project).where(
                Project.id == payload.related_project_id,
                Project.workspace_id == ctx.workspace.id,
            )
        )
        if not proj:
            raise HTTPException(status_code=404, detail="Related project not found in workspace.")

    conflicts = (
        []
        if payload.all_day
        else detect_calendar_conflicts(
            db,
            workspace_id=ctx.workspace.id,
            start_at=start_utc,
            end_at=end_utc,
        )
    )

    ev = CalendarEvent(
        workspace_id=ctx.workspace.id,
        created_by_id=ctx.user.id,
        title=payload.title.strip(),
        description=payload.description,
        start_at=start_utc,
        end_at=end_utc,
        all_day=payload.all_day,
        location=payload.location,
        category=payload.category,
        timezone=payload.timezone or "Asia/Kolkata",
        related_task_id=payload.related_task_id,
        related_project_id=payload.related_project_id,
    )
    db.add(ev)
    db.flush()

    for mins in dict.fromkeys(payload.reminder_minutes):
        if mins >= 0:
            db.add(
                EventReminder(
                    workspace_id=ctx.workspace.id,
                    event_id=ev.id,
                    minutes_before=mins,
                )
            )

    record_audit_log(
        db,
        action="calendar.event_create",
        resource_type="calendar_event",
        resource_id=str(ev.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created event '{ev.title}'.",
    )
    db.commit()
    db.refresh(ev)
    return _serialize_event(db, ev, conflicts=conflicts)


@router.get("/events/{event_id}", response_model=CalendarEventOut)
def get_calendar_event(
    event_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CalendarEventOut:
    ev = db.scalar(
        select(CalendarEvent).where(
            CalendarEvent.id == event_id,
            CalendarEvent.workspace_id == ctx.workspace.id,
        )
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Calendar event not found.")
    return _serialize_event(db, ev)


@router.patch("/events/{event_id}", response_model=CalendarEventOut)
def update_calendar_event(
    event_id: uuid.UUID,
    payload: CalendarEventUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CalendarEventOut:
    ev = db.scalar(
        select(CalendarEvent).where(
            CalendarEvent.id == event_id,
            CalendarEvent.workspace_id == ctx.workspace.id,
        )
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Calendar event not found.")

    updates = payload.model_dump(exclude_unset=True)
    archived = updates.pop("archived", None)
    if "start_at" in updates and updates["start_at"] is not None:
        updates["start_at"] = _to_utc(updates["start_at"])
    if "end_at" in updates and updates["end_at"] is not None:
        updates["end_at"] = _to_utc(updates["end_at"])

    for k, v in updates.items():
        if k == "title" and isinstance(v, str):
            v = v.strip()
        setattr(ev, k, v)

    if ev.end_at < ev.start_at:
        raise HTTPException(status_code=400, detail="Event end must be after start.")

    if archived is True:
        ev.archived_at = utc_now()
    elif archived is False:
        ev.archived_at = None

    conflicts = (
        []
        if ev.all_day or ev.archived_at is not None
        else detect_calendar_conflicts(
            db,
            workspace_id=ctx.workspace.id,
            start_at=ev.start_at,
            end_at=ev.end_at,
            exclude_event_id=ev.id,
        )
    )
    db.commit()
    db.refresh(ev)
    return _serialize_event(db, ev, conflicts=conflicts)


@router.delete("/events/{event_id}", response_model=CalendarEventOut)
def archive_calendar_event(
    event_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CalendarEventOut:
    ev = db.scalar(
        select(CalendarEvent).where(
            CalendarEvent.id == event_id,
            CalendarEvent.workspace_id == ctx.workspace.id,
        )
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Calendar event not found.")
    ev.archived_at = utc_now()
    db.commit()
    db.refresh(ev)
    return _serialize_event(db, ev)
