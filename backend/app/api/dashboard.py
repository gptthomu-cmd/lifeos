"""Dashboard summary endpoint aggregating live authorized Stage 4 database records."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.calendar import _serialize_event
from app.api.deps import WorkspaceContext, get_workspace_context
from app.api.goals import _serialize_goal
from app.api.notes import _serialize_note
from app.api.projects import _serialize_project
from app.api.tasks import _serialize_task
from app.database.session import get_db
from app.models.knowledge import Note
from app.models.productivity import CalendarEvent, Goal, Habit, HabitLog, Project, Task
from app.schemas.productivity import DashboardSummaryOut
from app.services.productivity import local_today, sync_workspace_notifications

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> DashboardSummaryOut:
    """Return authorized live workspace aggregates and recent slices."""
    ws_id = ctx.workspace.id
    today = local_today()
    now_utc = datetime.now(timezone.utc)
    week_ago = now_utc - timedelta(days=7)

    # Keep deduplicated in-app notifications synchronized
    sync_workspace_notifications(db, workspace_id=ws_id, user_id=ctx.user.id)

    all_tasks = db.scalars(
        select(Task)
        .where(Task.workspace_id == ws_id, Task.archived_at.is_(None))
        .order_by(Task.created_at.desc())
    ).all()

    tasks_today_count = sum(
        1
        for t in all_tasks
        if t.due_date == today and t.status not in {"cancelled"}
    )
    completed_tasks_count = sum(1 for t in all_tasks if t.status == "completed")
    overdue_tasks_count = sum(
        1
        for t in all_tasks
        if t.due_date is not None
        and t.due_date < today
        and t.status not in {"completed", "cancelled"}
    )
    weekly_completed_tasks = sum(
        1
        for t in all_tasks
        if t.status == "completed"
        and t.completed_at is not None
        and (
            t.completed_at.replace(tzinfo=timezone.utc)
            if t.completed_at.tzinfo is None
            else t.completed_at
        )
        >= week_ago
    )

    projects = db.scalars(
        select(Project)
        .where(
            Project.workspace_id == ws_id,
            Project.archived_at.is_(None),
            Project.status.in_(["planning", "active"]),
        )
        .order_by(Project.created_at.desc())
    ).all()

    goals = db.scalars(
        select(Goal)
        .where(
            Goal.workspace_id == ws_id,
            Goal.archived_at.is_(None),
            Goal.status.in_(["planned", "active"]),
        )
        .order_by(Goal.created_at.desc())
    ).all()
    avg_goal_progress = (
        round(sum(g.progress for g in goals) / len(goals)) if goals else 0
    )

    upcoming_events = db.scalars(
        select(CalendarEvent)
        .where(
            CalendarEvent.workspace_id == ws_id,
            CalendarEvent.archived_at.is_(None),
            CalendarEvent.end_at >= now_utc,
        )
        .order_by(CalendarEvent.start_at.asc())
    ).all()

    habits = db.scalars(
        select(Habit).where(
            Habit.workspace_id == ws_id,
            Habit.archived_at.is_(None),
            Habit.is_active.is_(True),
        )
    ).all()
    today_logs = db.scalars(
        select(HabitLog).where(
            HabitLog.workspace_id == ws_id,
            HabitLog.log_date == today,
            HabitLog.completed.is_(True),
        )
    ).all()
    completed_habit_ids = {l.habit_id for l in today_logs}

    recent_notes = db.scalars(
        select(Note)
        .where(Note.workspace_id == ws_id, Note.archived_at.is_(None))
        .order_by(Note.is_pinned.desc(), Note.updated_at.desc())
    ).all()

    return DashboardSummaryOut(
        workspace_id=ws_id,
        today_date=today,
        tasks_today_count=tasks_today_count,
        completed_tasks_count=completed_tasks_count,
        overdue_tasks_count=overdue_tasks_count,
        active_projects_count=len(projects),
        active_goals_count=len(goals),
        avg_goal_progress=avg_goal_progress,
        upcoming_events_count=len(upcoming_events),
        habits_total_count=len(habits),
        habits_completed_today_count=sum(
            1 for h in habits if h.id in completed_habit_ids
        ),
        recent_notes_count=len(recent_notes),
        weekly_completed_tasks=weekly_completed_tasks,
        recent_tasks=[_serialize_task(db, t) for t in all_tasks[:6]],
        recent_projects=[_serialize_project(db, p) for p in projects[:4]],
        recent_goals=[_serialize_goal(db, g) for g in goals[:4]],
        upcoming_events=[_serialize_event(db, ev) for ev in upcoming_events[:5]],
        recent_notes=[_serialize_note(db, n) for n in recent_notes[:4]],
    )
