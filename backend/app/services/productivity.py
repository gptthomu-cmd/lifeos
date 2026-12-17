"""Shared productivity business logic: progress, streaks, conflicts, and reminders."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.productivity import (
    CalendarEvent,
    HabitLog,
    Project,
    ProjectActivity,
    Task,
)
from app.models.system import Notification, NotificationPreference

DEFAULT_TZ = ZoneInfo("Asia/Kolkata")


def local_today(tz_name: str = "Asia/Kolkata") -> date:
    """Return today's date in the requested IANA timezone (defaults to Asia/Kolkata)."""
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = DEFAULT_TZ
    return datetime.now(tz).date()


def recalculate_project_progress(
    db: Session, project_id: uuid.UUID | None, *, actor_id: uuid.UUID | None = None
) -> None:
    """Recalculate project progress from completed vs eligible tasks unless manual_progress=True."""
    if not project_id:
        return
    project = db.scalar(select(Project).where(Project.id == project_id))
    if not project or project.manual_progress:
        return

    eligible = db.scalars(
        select(Task).where(
            Task.project_id == project_id,
            Task.archived_at.is_(None),
            Task.status != "cancelled",
        )
    ).all()
    if not eligible:
        project.progress = 0
    else:
        completed = sum(1 for t in eligible if t.status == "completed")
        project.progress = round((completed / len(eligible)) * 100)

    if actor_id:
        db.add(
            ProjectActivity(
                workspace_id=project.workspace_id,
                project_id=project.id,
                user_id=actor_id,
                action="project.progress_recalculated",
                summary=f"Project progress updated to {project.progress}%.",
            )
        )


def compute_habit_metrics(
    logs: list[HabitLog], ref_date: date
) -> tuple[int, int, bool, int, list[dict[str, object]]]:
    """Compute honest current_streak, longest_streak, completed_today, weekly_completions, and 30d heatmap."""
    completed_dates = sorted({log.log_date for log in logs if log.completed})
    completed_set = set(completed_dates)
    completed_today = ref_date in completed_set

    current_streak = 0
    cursor = ref_date if completed_today else ref_date - timedelta(days=1)
    while cursor in completed_set:
        current_streak += 1
        cursor -= timedelta(days=1)

    longest_streak = 0
    run = 0
    prev_day: date | None = None
    for d in completed_dates:
        if prev_day is not None and d == prev_day + timedelta(days=1):
            run += 1
        else:
            run = 1
        if run > longest_streak:
            longest_streak = run
        prev_day = d

    week_start = ref_date - timedelta(days=6)
    weekly_completions = sum(1 for d in completed_dates if week_start <= d <= ref_date)

    heatmap_30d = [
        {
            "date": (ref_date - timedelta(days=offset)).isoformat(),
            "completed": (ref_date - timedelta(days=offset)) in completed_set,
        }
        for offset in range(29, -1, -1)
    ]
    return current_streak, longest_streak, completed_today, weekly_completions, heatmap_30d


def detect_calendar_conflicts(
    db: Session,
    *,
    workspace_id: uuid.UUID,
    start_at: datetime,
    end_at: datetime,
    exclude_event_id: uuid.UUID | None = None,
) -> list[str]:
    """Return titles of overlapping active non-all-day events in the same workspace."""
    stmt = select(CalendarEvent).where(
        CalendarEvent.workspace_id == workspace_id,
        CalendarEvent.archived_at.is_(None),
        CalendarEvent.all_day.is_(False),
        CalendarEvent.start_at < end_at,
        CalendarEvent.end_at > start_at,
    )
    if exclude_event_id:
        stmt = stmt.where(CalendarEvent.id != exclude_event_id)

    overlaps = db.scalars(stmt).all()
    return [f"Overlaps with '{ev.title}'" for ev in overlaps]


def sync_workspace_notifications(
    db: Session, *, workspace_id: uuid.UUID, user_id: uuid.UUID
) -> int:
    """Create deduplicated in-app notifications for overdue tasks & upcoming deadlines."""
    pref = db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.workspace_id == workspace_id,
            NotificationPreference.user_id == user_id,
        )
    )
    if not pref:
        pref = NotificationPreference(workspace_id=workspace_id, user_id=user_id)
        db.add(pref)
        db.flush()

    today = local_today()
    created_count = 0

    def _ensure_notif(dedupe_key: str, category: str, title: str, message: str, link: str) -> None:
        nonlocal created_count
        existing = db.scalar(
            select(Notification).where(
                Notification.workspace_id == workspace_id,
                Notification.user_id == user_id,
                Notification.dedupe_key == dedupe_key,
            )
        )
        if not existing:
            db.add(
                Notification(
                    workspace_id=workspace_id,
                    user_id=user_id,
                    category=category,
                    title=title,
                    message=message,
                    link=link,
                    dedupe_key=dedupe_key,
                )
            )
            created_count += 1

    if pref.overdue_tasks:
        overdue = db.scalars(
            select(Task).where(
                Task.workspace_id == workspace_id,
                Task.archived_at.is_(None),
                Task.status.notin_(["completed", "cancelled"]),
                Task.due_date.is_not(None),
                Task.due_date < today,
            )
        ).all()
        for t in overdue[:10]:
            _ensure_notif(
                f"overdue-task:{t.id}:{t.due_date}",
                "task_overdue",
                f"Overdue task: {t.title}",
                f"Task was due on {t.due_date}.",
                "/tasks",
            )

    if pref.task_deadlines:
        tomorrow = today + timedelta(days=1)
        due_soon = db.scalars(
            select(Task).where(
                Task.workspace_id == workspace_id,
                Task.archived_at.is_(None),
                Task.status.notin_(["completed", "cancelled"]),
                Task.due_date.is_not(None),
                Task.due_date >= today,
                Task.due_date <= tomorrow,
            )
        ).all()
        for t in due_soon[:10]:
            _ensure_notif(
                f"due-task:{t.id}:{t.due_date}",
                "task_deadline",
                f"Upcoming task deadline: {t.title}",
                f"Due on {t.due_date}.",
                "/tasks",
            )

    if pref.calendar_events:
        now_utc = datetime.now(timezone.utc)
        soon_utc = now_utc + timedelta(hours=24)
        events = db.scalars(
            select(CalendarEvent).where(
                CalendarEvent.workspace_id == workspace_id,
                CalendarEvent.archived_at.is_(None),
                CalendarEvent.start_at >= now_utc,
                CalendarEvent.start_at <= soon_utc,
            )
        ).all()
        for ev in events[:10]:
            _ensure_notif(
                f"upcoming-event:{ev.id}:{ev.start_at.date()}",
                "calendar_event",
                f"Upcoming event: {ev.title}",
                f"Starts at {ev.start_at.astimezone(DEFAULT_TZ).strftime('%Y-%m-%d %H:%M IST')}.",
                "/calendar",
            )

    if created_count:
        db.commit()
    return created_count
