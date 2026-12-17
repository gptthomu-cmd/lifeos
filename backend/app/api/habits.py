"""Habit tracking endpoints with duplicate check-in protection and honest streaks."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.productivity import Habit, HabitLog
from app.schemas.productivity import (
    HabitCheckInCreate,
    HabitCreate,
    HabitHistoryOut,
    HabitLogOut,
    HabitOut,
    HabitUpdate,
)
from app.services.productivity import compute_habit_metrics, local_today

router = APIRouter(prefix="/habits", tags=["habits"])


def _serialize_habit(db: Session, habit: Habit) -> tuple[HabitOut, list[HabitLog], list[dict[str, object]]]:
    logs = list(
        db.scalars(
            select(HabitLog)
            .where(HabitLog.habit_id == habit.id)
            .order_by(HabitLog.log_date.desc())
        )
    )
    ref = local_today()
    cur_streak, longest_streak, completed_today, weekly_completions, heatmap = (
        compute_habit_metrics(logs, ref)
    )
    out = HabitOut(
        id=habit.id,
        workspace_id=habit.workspace_id,
        name=habit.name,
        description=habit.description,
        category=habit.category,
        frequency=habit.frequency,
        schedule_days=habit.schedule_days,
        start_date=habit.start_date,
        target_per_period=habit.target_per_period,
        reminder_time=habit.reminder_time,
        is_active=habit.is_active,
        current_streak=cur_streak,
        longest_streak=longest_streak,
        completed_today=completed_today,
        weekly_completions=weekly_completions,
        archived_at=habit.archived_at,
        created_at=habit.created_at,
    )
    return out, logs, heatmap


@router.get("", response_model=list[HabitOut])
def list_habits(
    category: str | None = Query(default=None),
    frequency: str | None = Query(default=None),
    active_only: bool = Query(default=True),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[HabitOut]:
    stmt = select(Habit).where(
        Habit.workspace_id == ctx.workspace.id, Habit.archived_at.is_(None)
    )
    if active_only:
        stmt = stmt.where(Habit.is_active.is_(True))
    if category:
        stmt = stmt.where(Habit.category == category)
    if frequency:
        stmt = stmt.where(Habit.frequency == frequency)
    rows = db.scalars(stmt.order_by(Habit.created_at.desc())).all()
    return [_serialize_habit(db, r)[0] for r in rows]


@router.post("", response_model=HabitOut, status_code=status.HTTP_201_CREATED)
def create_habit(
    payload: HabitCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> HabitOut:
    habit = Habit(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        name=payload.name.strip(),
        description=payload.description,
        category=payload.category,
        frequency=payload.frequency,
        schedule_days=payload.schedule_days,
        start_date=payload.start_date or local_today(),
        target_per_period=payload.target_per_period,
        reminder_time=payload.reminder_time,
    )
    db.add(habit)
    db.flush()
    record_audit_log(
        db,
        action="habit.create",
        resource_type="habit",
        resource_id=str(habit.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created habit '{habit.name}'.",
    )
    db.commit()
    db.refresh(habit)
    return _serialize_habit(db, habit)[0]


@router.get("/{habit_id}", response_model=HabitOut)
def get_habit(
    habit_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> HabitOut:
    habit = db.scalar(
        select(Habit).where(Habit.id == habit_id, Habit.workspace_id == ctx.workspace.id)
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    return _serialize_habit(db, habit)[0]


@router.patch("/{habit_id}", response_model=HabitOut)
def update_habit(
    habit_id: uuid.UUID,
    payload: HabitUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> HabitOut:
    habit = db.scalar(
        select(Habit).where(Habit.id == habit_id, Habit.workspace_id == ctx.workspace.id)
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    updates = payload.model_dump(exclude_unset=True)
    archived = updates.pop("archived", None)
    for k, v in updates.items():
        if k == "name" and isinstance(v, str):
            v = v.strip()
        setattr(habit, k, v)
    if archived is True:
        habit.archived_at = utc_now()
        habit.is_active = False
    elif archived is False:
        habit.archived_at = None
    db.commit()
    db.refresh(habit)
    return _serialize_habit(db, habit)[0]


@router.post("/{habit_id}/check-ins", response_model=HabitLogOut, status_code=status.HTTP_201_CREATED)
def log_habit_checkin(
    habit_id: uuid.UUID,
    payload: HabitCheckInCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> HabitLogOut:
    """Record a daily habit check-in; prevents duplicates unless allow_update=True with audit."""
    habit = db.scalar(
        select(Habit).where(
            Habit.id == habit_id,
            Habit.workspace_id == ctx.workspace.id,
            Habit.archived_at.is_(None),
        )
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")

    target_date = payload.log_date or local_today()
    existing = db.scalar(
        select(HabitLog).where(
            HabitLog.habit_id == habit.id, HabitLog.log_date == target_date
        )
    )
    if existing:
        if not payload.allow_update:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Habit already logged for {target_date}. Pass allow_update=true to correct it.",
            )
        existing.completed = payload.completed
        existing.count = payload.count
        existing.notes = payload.notes
        existing.corrected_reason = payload.corrected_reason or "User entry correction"
        record_audit_log(
            db,
            action="habit.log_correct",
            resource_type="habit_log",
            resource_id=str(existing.id),
            user_id=ctx.user.id,
            workspace_id=ctx.workspace.id,
            detail=f"Corrected habit log for {target_date}: {existing.corrected_reason}",
        )
        db.commit()
        db.refresh(existing)
        return HabitLogOut(
            id=existing.id,
            habit_id=existing.habit_id,
            log_date=existing.log_date,
            completed=existing.completed,
            count=existing.count,
            notes=existing.notes,
            corrected_reason=existing.corrected_reason,
            created_at=existing.created_at,
            updated_at=existing.updated_at,
        )

    log_entry = HabitLog(
        workspace_id=ctx.workspace.id,
        habit_id=habit.id,
        user_id=ctx.user.id,
        log_date=target_date,
        completed=payload.completed,
        count=payload.count,
        notes=payload.notes,
    )
    db.add(log_entry)
    db.flush()
    record_audit_log(
        db,
        action="habit.checkin",
        resource_type="habit_log",
        resource_id=str(log_entry.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Checked in habit '{habit.name}' for {target_date}.",
    )
    db.commit()
    db.refresh(log_entry)
    return HabitLogOut(
        id=log_entry.id,
        habit_id=log_entry.habit_id,
        log_date=log_entry.log_date,
        completed=log_entry.completed,
        count=log_entry.count,
        notes=log_entry.notes,
        corrected_reason=log_entry.corrected_reason,
        created_at=log_entry.created_at,
        updated_at=log_entry.updated_at,
    )


@router.get("/{habit_id}/history", response_model=HabitHistoryOut)
def get_habit_history(
    habit_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> HabitHistoryOut:
    habit = db.scalar(
        select(Habit).where(Habit.id == habit_id, Habit.workspace_id == ctx.workspace.id)
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    habit_out, logs, heatmap = _serialize_habit(db, habit)
    completed_30 = sum(1 for item in heatmap if item["completed"])
    rate = round((completed_30 / 30) * 100)
    return HabitHistoryOut(
        habit=habit_out,
        logs=[
            HabitLogOut(
                id=l.id,
                habit_id=l.habit_id,
                log_date=l.log_date,
                completed=l.completed,
                count=l.count,
                notes=l.notes,
                corrected_reason=l.corrected_reason,
                created_at=l.created_at,
                updated_at=l.updated_at,
            )
            for l in logs[:60]
        ],
        heatmap_30d=heatmap,
        monthly_completion_rate=rate,
    )
