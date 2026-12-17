"""Goal and milestone management endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.productivity import Goal, GoalMilestone
from app.schemas.productivity import (
    GoalCreate,
    GoalOut,
    GoalUpdate,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
)
from app.services.productivity import local_today

router = APIRouter(prefix="/goals", tags=["goals"])


def _serialize_goal(db: Session, goal: Goal) -> GoalOut:
    milestones = db.scalars(
        select(GoalMilestone).where(GoalMilestone.goal_id == goal.id)
    ).all()
    today = local_today()
    is_overdue = bool(
        goal.target_date
        and goal.target_date < today
        and goal.status not in {"completed", "cancelled"}
    )
    return GoalOut(
        id=goal.id,
        workspace_id=goal.workspace_id,
        owner_id=goal.owner_id,
        title=goal.title,
        description=goal.description,
        category=goal.category,
        start_date=goal.start_date,
        target_date=goal.target_date,
        status=goal.status,
        priority=goal.priority,
        progress=goal.progress,
        measurement_type=goal.measurement_type,
        target_value=goal.target_value,
        current_value=goal.current_value,
        unit=goal.unit,
        completed_at=goal.completed_at,
        archived_at=goal.archived_at,
        milestone_count=len(milestones),
        completed_milestone_count=sum(1 for m in milestones if m.is_completed),
        is_overdue=is_overdue,
        created_at=goal.created_at,
        updated_at=goal.updated_at,
    )


@router.get("", response_model=list[GoalOut])
def list_goals(
    category: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[GoalOut]:
    stmt = select(Goal).where(Goal.workspace_id == ctx.workspace.id)
    if not include_archived:
        stmt = stmt.where(Goal.archived_at.is_(None))
    if category:
        stmt = stmt.where(Goal.category == category)
    if status_filter:
        stmt = stmt.where(Goal.status == status_filter)
    rows = db.scalars(
        stmt.order_by(Goal.created_at.desc()).offset(offset).limit(limit)
    ).all()
    return [_serialize_goal(db, row) for row in rows]


@router.post("", response_model=GoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(
    payload: GoalCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> GoalOut:
    goal = Goal(
        workspace_id=ctx.workspace.id,
        owner_id=ctx.user.id,
        title=payload.title.strip(),
        description=payload.description,
        category=payload.category,
        start_date=payload.start_date,
        target_date=payload.target_date,
        status=payload.status,
        priority=payload.priority,
        progress=payload.progress,
        measurement_type=payload.measurement_type,
        target_value=payload.target_value,
        current_value=payload.current_value,
        unit=payload.unit,
        completed_at=utc_now() if payload.status == "completed" else None,
    )
    db.add(goal)
    db.flush()
    record_audit_log(
        db,
        action="goal.create",
        resource_type="goal",
        resource_id=str(goal.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created goal '{goal.title}'.",
    )
    db.commit()
    db.refresh(goal)
    return _serialize_goal(db, goal)


@router.get("/{goal_id}", response_model=GoalOut)
def get_goal(
    goal_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> GoalOut:
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.workspace_id == ctx.workspace.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    return _serialize_goal(db, goal)


@router.patch("/{goal_id}", response_model=GoalOut)
def update_goal(
    goal_id: uuid.UUID,
    payload: GoalUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> GoalOut:
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.workspace_id == ctx.workspace.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    updates = payload.model_dump(exclude_unset=True)
    archived = updates.pop("archived", None)
    for k, v in updates.items():
        if k == "title" and isinstance(v, str):
            v = v.strip()
        setattr(goal, k, v)

    # Numeric target progress calculation without arbitrarily auto-marking goal completed
    if (
        goal.measurement_type == "numeric"
        and "progress" not in updates
        and goal.target_value > 0
    ):
        goal.progress = max(
            0, min(100, round((float(goal.current_value) / float(goal.target_value)) * 100))
        )

    if "status" in updates:
        goal.completed_at = utc_now() if goal.status == "completed" else None

    if archived is True:
        goal.archived_at = utc_now()
    elif archived is False:
        goal.archived_at = None

    db.commit()
    db.refresh(goal)
    return _serialize_goal(db, goal)


@router.delete("/{goal_id}", response_model=GoalOut)
def archive_goal(
    goal_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> GoalOut:
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.workspace_id == ctx.workspace.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    goal.archived_at = utc_now()
    db.commit()
    db.refresh(goal)
    return _serialize_goal(db, goal)


@router.get("/{goal_id}/milestones", response_model=list[MilestoneOut])
def list_milestones(
    goal_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[MilestoneOut]:
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.workspace_id == ctx.workspace.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    rows = db.scalars(
        select(GoalMilestone)
        .where(GoalMilestone.goal_id == goal.id)
        .order_by(GoalMilestone.position.asc(), GoalMilestone.created_at.asc())
    ).all()
    return [
        MilestoneOut(
            id=m.id,
            goal_id=m.goal_id,
            title=m.title,
            target_date=m.target_date,
            is_completed=m.is_completed,
            completed_at=m.completed_at,
            position=m.position,
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.post(
    "/{goal_id}/milestones",
    response_model=MilestoneOut,
    status_code=status.HTTP_201_CREATED,
)
def create_milestone(
    goal_id: uuid.UUID,
    payload: MilestoneCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> MilestoneOut:
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.workspace_id == ctx.workspace.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    m = GoalMilestone(
        workspace_id=ctx.workspace.id,
        goal_id=goal.id,
        title=payload.title.strip(),
        target_date=payload.target_date,
        position=payload.position,
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return MilestoneOut(
        id=m.id,
        goal_id=m.goal_id,
        title=m.title,
        target_date=m.target_date,
        is_completed=m.is_completed,
        completed_at=m.completed_at,
        position=m.position,
        created_at=m.created_at,
    )


@router.patch("/{goal_id}/milestones/{milestone_id}", response_model=MilestoneOut)
def update_milestone(
    goal_id: uuid.UUID,
    milestone_id: uuid.UUID,
    payload: MilestoneUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> MilestoneOut:
    m = db.scalar(
        select(GoalMilestone).where(
            GoalMilestone.id == milestone_id,
            GoalMilestone.goal_id == goal_id,
            GoalMilestone.workspace_id == ctx.workspace.id,
        )
    )
    if not m:
        raise HTTPException(status_code=404, detail="Milestone not found.")
    updates = payload.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(m, k, v)
    if "is_completed" in updates:
        m.completed_at = utc_now() if m.is_completed else None
    db.commit()
    db.refresh(m)
    return MilestoneOut(
        id=m.id,
        goal_id=m.goal_id,
        title=m.title,
        target_date=m.target_date,
        is_completed=m.is_completed,
        completed_at=m.completed_at,
        position=m.position,
        created_at=m.created_at,
    )
