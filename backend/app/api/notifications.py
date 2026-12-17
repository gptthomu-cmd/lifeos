"""In-app notifications and preferences endpoints (Stage 3/4 foundation)."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context
from app.database.session import get_db
from app.models.system import Notification, NotificationPreference
from app.schemas.system import (
    NotificationOut,
    NotificationPreferenceOut,
    NotificationPreferenceUpdate,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationOut], summary="List workspace notifications")
def list_notifications(
    unread_only: bool = False,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[NotificationOut]:
    """Return in-app notifications scoped to user and authorized workspace."""
    stmt = select(Notification).where(
        Notification.workspace_id == ctx.workspace.id,
        Notification.user_id == ctx.user.id,
    )
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    rows = db.scalars(stmt.order_by(Notification.created_at.desc()).limit(50)).all()
    return [
        NotificationOut(
            id=n.id,
            workspace_id=n.workspace_id,
            category=n.category,
            title=n.title,
            message=n.message,
            link=n.link,
            is_read=n.is_read,
            created_at=n.created_at,
        )
        for n in rows
    ]


@router.post("/{notification_id}/read", response_model=NotificationOut, summary="Mark notification read")
def mark_notification_read(
    notification_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NotificationOut:
    """Mark a notification as read if owned by the caller in the active workspace."""
    notif = db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.workspace_id == ctx.workspace.id,
            Notification.user_id == ctx.user.id,
        )
    )
    if not notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found."
        )
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return NotificationOut(
        id=notif.id,
        workspace_id=notif.workspace_id,
        category=notif.category,
        title=notif.title,
        message=notif.message,
        link=notif.link,
        is_read=notif.is_read,
        created_at=notif.created_at,
    )


@router.get(
    "/preferences",
    response_model=NotificationPreferenceOut,
    summary="Get workspace notification preferences",
)
def get_notification_preferences(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NotificationPreferenceOut:
    """Return or initialize notification preferences for the workspace."""
    pref = db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.workspace_id == ctx.workspace.id,
            NotificationPreference.user_id == ctx.user.id,
        )
    )
    if not pref:
        pref = NotificationPreference(workspace_id=ctx.workspace.id, user_id=ctx.user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return NotificationPreferenceOut(
        task_deadlines=pref.task_deadlines,
        overdue_tasks=pref.overdue_tasks,
        calendar_events=pref.calendar_events,
        goal_milestones=pref.goal_milestones,
        habit_reminders=pref.habit_reminders,
        project_deadlines=pref.project_deadlines,
    )


@router.patch(
    "/preferences",
    response_model=NotificationPreferenceOut,
    summary="Update workspace notification preferences",
)
def update_notification_preferences(
    payload: NotificationPreferenceUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NotificationPreferenceOut:
    """Update notification preferences for the authorized workspace."""
    pref = db.scalar(
        select(NotificationPreference).where(
            NotificationPreference.workspace_id == ctx.workspace.id,
            NotificationPreference.user_id == ctx.user.id,
        )
    )
    if not pref:
        pref = NotificationPreference(workspace_id=ctx.workspace.id, user_id=ctx.user.id)
        db.add(pref)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(pref, field, value)

    db.commit()
    db.refresh(pref)
    return NotificationPreferenceOut(
        task_deadlines=pref.task_deadlines,
        overdue_tasks=pref.overdue_tasks,
        calendar_events=pref.calendar_events,
        goal_milestones=pref.goal_milestones,
        habit_reminders=pref.habit_reminders,
        project_deadlines=pref.project_deadlines,
    )
