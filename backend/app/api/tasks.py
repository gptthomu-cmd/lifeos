"""Task management REST endpoints with filtering, dependencies, subtasks, and workspace auth."""

from __future__ import annotations

import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.productivity import Goal, Project, Task, TaskDependency, TaskTag
from app.schemas.productivity import TaskBulkUpdate, TaskCreate, TaskOut, TaskUpdate
from app.services.productivity import local_today, recalculate_project_progress

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _serialize_task(db: Session, task: Task) -> TaskOut:
    tags = list(
        db.scalars(select(TaskTag.tag).where(TaskTag.task_id == task.id).order_by(TaskTag.tag))
    )
    deps = list(
        db.scalars(
            select(TaskDependency.depends_on_task_id).where(
                TaskDependency.task_id == task.id
            )
        )
    )
    subtask_count = db.scalar(
        select(func.count(Task.id)).where(
            Task.parent_task_id == task.id, Task.archived_at.is_(None)
        )
    ) or 0
    return TaskOut(
        id=task.id,
        workspace_id=task.workspace_id,
        created_by_id=task.created_by_id,
        assigned_user_id=task.assigned_user_id,
        project_id=task.project_id,
        goal_id=task.goal_id,
        parent_task_id=task.parent_task_id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        start_date=task.start_date,
        scheduled_at=task.scheduled_at,
        completed_at=task.completed_at,
        estimated_minutes=task.estimated_minutes,
        actual_minutes=task.actual_minutes,
        recurrence_rule=task.recurrence_rule,
        tags=tags,
        depends_on_task_ids=deps,
        subtask_count=int(subtask_count),
        archived_at=task.archived_at,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _validate_links(
    db: Session,
    *,
    workspace_id: uuid.UUID,
    project_id: uuid.UUID | None,
    goal_id: uuid.UUID | None,
    parent_task_id: uuid.UUID | None,
    depends_on_ids: list[uuid.UUID] | None,
    self_id: uuid.UUID | None = None,
) -> None:
    if project_id:
        proj = db.scalar(
            select(Project).where(Project.id == project_id, Project.workspace_id == workspace_id)
        )
        if not proj:
            raise HTTPException(status_code=404, detail="Linked project not found in workspace.")
    if goal_id:
        goal = db.scalar(
            select(Goal).where(Goal.id == goal_id, Goal.workspace_id == workspace_id)
        )
        if not goal:
            raise HTTPException(status_code=404, detail="Linked goal not found in workspace.")
    if parent_task_id:
        if self_id and parent_task_id == self_id:
            raise HTTPException(status_code=400, detail="Task cannot be its own parent.")
        parent = db.scalar(
            select(Task).where(Task.id == parent_task_id, Task.workspace_id == workspace_id)
        )
        if not parent:
            raise HTTPException(status_code=404, detail="Parent task not found in workspace.")
    if depends_on_ids:
        for dep_id in depends_on_ids:
            if self_id and dep_id == self_id:
                raise HTTPException(status_code=400, detail="Task cannot depend on itself.")
            dep = db.scalar(
                select(Task).where(Task.id == dep_id, Task.workspace_id == workspace_id)
            )
            if not dep:
                raise HTTPException(
                    status_code=404,
                    detail="Dependency task not found in workspace.",
                )


def _sync_tags_and_deps(
    db: Session,
    *,
    workspace_id: uuid.UUID,
    task_id: uuid.UUID,
    tags: list[str] | None,
    depends_on_ids: list[uuid.UUID] | None,
) -> None:
    if tags is not None:
        db.execute(delete(TaskTag).where(TaskTag.task_id == task_id))
        clean_tags = sorted({t.strip().lower() for t in tags if t.strip()})
        for tag in clean_tags:
            db.add(TaskTag(workspace_id=workspace_id, task_id=task_id, tag=tag))
    if depends_on_ids is not None:
        db.execute(delete(TaskDependency).where(TaskDependency.task_id == task_id))
        for dep_id in dict.fromkeys(depends_on_ids):
            db.add(
                TaskDependency(
                    workspace_id=workspace_id,
                    task_id=task_id,
                    depends_on_task_id=dep_id,
                )
            )


@router.get("", response_model=list[TaskOut], summary="List workspace tasks")
def list_tasks(
    view: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    project_id: uuid.UUID | None = Query(default=None),
    goal_id: uuid.UUID | None = Query(default=None),
    tag: str | None = Query(default=None),
    search: str | None = Query(default=None),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[TaskOut]:
    """List authorized workspace tasks with view presets, filtering, search, and pagination."""
    stmt = select(Task).where(Task.workspace_id == ctx.workspace.id)
    if not include_archived:
        stmt = stmt.where(Task.archived_at.is_(None))
    if status_filter:
        stmt = stmt.where(Task.status == status_filter)
    if priority:
        stmt = stmt.where(Task.priority == priority)
    if project_id:
        stmt = stmt.where(Task.project_id == project_id)
    if goal_id:
        stmt = stmt.where(Task.goal_id == goal_id)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Task.title.ilike(pattern), Task.description.ilike(pattern)))
    if tag and tag.strip():
        subq = select(TaskTag.task_id).where(
            TaskTag.workspace_id == ctx.workspace.id,
            TaskTag.tag == tag.strip().lower(),
        )
        stmt = stmt.where(Task.id.in_(subq))

    today = local_today()
    if view == "today":
        stmt = stmt.where(Task.due_date == today, Task.status != "cancelled")
    elif view == "upcoming":
        stmt = stmt.where(
            Task.due_date.is_not(None),
            Task.due_date > today,
            Task.due_date <= today + timedelta(days=7),
            Task.status.notin_(["completed", "cancelled"]),
        )
    elif view == "overdue":
        stmt = stmt.where(
            Task.due_date.is_not(None),
            Task.due_date < today,
            Task.status.notin_(["completed", "cancelled"]),
        )
    elif view == "completed":
        stmt = stmt.where(Task.status == "completed")
    elif view == "inbox":
        stmt = stmt.where(Task.status == "inbox")
    elif view == "my_tasks":
        stmt = stmt.where(
            or_(
                Task.assigned_user_id == ctx.user.id,
                Task.created_by_id == ctx.user.id,
            )
        )

    rows = db.scalars(
        stmt.order_by(Task.created_at.desc()).offset(offset).limit(limit)
    ).all()
    return [_serialize_task(db, row) for row in rows]


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    """Create a task inside the authorized workspace."""
    _validate_links(
        db,
        workspace_id=ctx.workspace.id,
        project_id=payload.project_id,
        goal_id=payload.goal_id,
        parent_task_id=payload.parent_task_id,
        depends_on_ids=payload.depends_on_task_ids,
    )

    task = Task(
        workspace_id=ctx.workspace.id,
        created_by_id=ctx.user.id,
        assigned_user_id=payload.assigned_user_id or ctx.user.id,
        project_id=payload.project_id,
        goal_id=payload.goal_id,
        parent_task_id=payload.parent_task_id,
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        due_date=payload.due_date,
        start_date=payload.start_date,
        scheduled_at=payload.scheduled_at,
        completed_at=utc_now() if payload.status == "completed" else None,
        estimated_minutes=payload.estimated_minutes,
        actual_minutes=payload.actual_minutes,
        recurrence_rule=payload.recurrence_rule,
    )
    db.add(task)
    db.flush()

    _sync_tags_and_deps(
        db,
        workspace_id=ctx.workspace.id,
        task_id=task.id,
        tags=payload.tags,
        depends_on_ids=payload.depends_on_task_ids,
    )
    recalculate_project_progress(db, task.project_id, actor_id=ctx.user.id)
    record_audit_log(
        db,
        action="task.create",
        resource_type="task",
        resource_id=str(task.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created task '{task.title}'.",
    )
    db.commit()
    db.refresh(task)
    return _serialize_task(db, task)


@router.post("/bulk-update", response_model=list[TaskOut])
def bulk_update_tasks(
    payload: TaskBulkUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[TaskOut]:
    """Safely update status or priority across selected tasks in the authorized workspace."""
    rows = db.scalars(
        select(Task).where(
            Task.workspace_id == ctx.workspace.id,
            Task.id.in_(payload.task_ids),
        )
    ).all()
    affected_projects: set[uuid.UUID] = set()
    for task in rows:
        if payload.status is not None:
            task.status = payload.status
            task.completed_at = utc_now() if payload.status == "completed" else None
        if payload.priority is not None:
            task.priority = payload.priority
        if task.project_id:
            affected_projects.add(task.project_id)
    for pid in affected_projects:
        recalculate_project_progress(db, pid, actor_id=ctx.user.id)
    db.commit()
    return [_serialize_task(db, r) for r in rows]


@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    task = db.scalar(
        select(Task).where(Task.id == task_id, Task.workspace_id == ctx.workspace.id)
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return _serialize_task(db, task)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: uuid.UUID,
    payload: TaskUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    task = db.scalar(
        select(Task).where(Task.id == task_id, Task.workspace_id == ctx.workspace.id)
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    updates = payload.model_dump(exclude_unset=True)
    _validate_links(
        db,
        workspace_id=ctx.workspace.id,
        project_id=updates.get("project_id"),
        goal_id=updates.get("goal_id"),
        parent_task_id=updates.get("parent_task_id"),
        depends_on_ids=updates.get("depends_on_task_ids"),
        self_id=task.id,
    )

    old_project_id = task.project_id
    tags = updates.pop("tags", None)
    deps = updates.pop("depends_on_task_ids", None)
    archived = updates.pop("archived", None)

    for key, val in updates.items():
        if key == "title" and isinstance(val, str):
            val = val.strip()
        setattr(task, key, val)

    if "status" in updates:
        task.completed_at = utc_now() if task.status == "completed" else None

    if archived is True:
        task.archived_at = utc_now()
    elif archived is False:
        task.archived_at = None

    _sync_tags_and_deps(
        db,
        workspace_id=ctx.workspace.id,
        task_id=task.id,
        tags=tags,
        depends_on_ids=deps,
    )
    recalculate_project_progress(db, old_project_id, actor_id=ctx.user.id)
    if task.project_id != old_project_id:
        recalculate_project_progress(db, task.project_id, actor_id=ctx.user.id)

    record_audit_log(
        db,
        action="task.update",
        resource_type="task",
        resource_id=str(task.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Updated task '{task.title}'.",
    )
    db.commit()
    db.refresh(task)
    return _serialize_task(db, task)


@router.delete("/{task_id}", response_model=TaskOut)
def archive_task(
    task_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    """Safely archive a task (soft delete) and update linked project progress."""
    task = db.scalar(
        select(Task).where(Task.id == task_id, Task.workspace_id == ctx.workspace.id)
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.archived_at = utc_now()
    recalculate_project_progress(db, task.project_id, actor_id=ctx.user.id)
    record_audit_log(
        db,
        action="task.archive",
        resource_type="task",
        resource_id=str(task.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Archived task '{task.title}'.",
    )
    db.commit()
    db.refresh(task)
    return _serialize_task(db, task)


@router.post("/{task_id}/complete", response_model=TaskOut)
def complete_task(
    task_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    task = db.scalar(
        select(Task).where(Task.id == task_id, Task.workspace_id == ctx.workspace.id)
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.status = "completed"
    task.completed_at = utc_now()
    recalculate_project_progress(db, task.project_id, actor_id=ctx.user.id)
    record_audit_log(
        db,
        action="task.complete",
        resource_type="task",
        resource_id=str(task.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
    )
    db.commit()
    db.refresh(task)
    return _serialize_task(db, task)


@router.post("/{task_id}/reopen", response_model=TaskOut)
def reopen_task(
    task_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TaskOut:
    task = db.scalar(
        select(Task).where(Task.id == task_id, Task.workspace_id == ctx.workspace.id)
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.status = "in_progress"
    task.completed_at = None
    recalculate_project_progress(db, task.project_id, actor_id=ctx.user.id)
    record_audit_log(
        db,
        action="task.reopen",
        resource_type="task",
        resource_id=str(task.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
    )
    db.commit()
    db.refresh(task)
    return _serialize_task(db, task)
