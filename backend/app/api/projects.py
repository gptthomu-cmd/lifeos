"""Project management endpoints with tasks, activity timeline, and progress tracking."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.api.tasks import _serialize_task
from app.database.base import utc_now
from app.database.session import get_db
from app.models.productivity import Project, ProjectActivity, ProjectMembership, Task
from app.schemas.productivity import (
    ProjectActivityOut,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    TaskOut,
)

router = APIRouter(prefix="/projects", tags=["projects"])


def _serialize_project(db: Session, project: Project) -> ProjectOut:
    eligible_tasks = db.scalars(
        select(Task).where(
            Task.project_id == project.id,
            Task.archived_at.is_(None),
            Task.status != "cancelled",
        )
    ).all()
    tags = [t.strip() for t in (project.tags_csv or "").split(",") if t.strip()]
    return ProjectOut(
        id=project.id,
        workspace_id=project.workspace_id,
        owner_id=project.owner_id,
        title=project.title,
        description=project.description,
        status=project.status,
        priority=project.priority,
        start_date=project.start_date,
        deadline=project.deadline,
        progress=project.progress,
        manual_progress=project.manual_progress,
        category=project.category,
        tags=tags,
        total_tasks=len(eligible_tasks),
        completed_tasks=sum(1 for t in eligible_tasks if t.status == "completed"),
        archived_at=project.archived_at,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectOut])
def list_projects(
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ProjectOut]:
    stmt = select(Project).where(Project.workspace_id == ctx.workspace.id)
    if not include_archived:
        stmt = stmt.where(Project.archived_at.is_(None))
    if status_filter:
        stmt = stmt.where(Project.status == status_filter)
    if priority:
        stmt = stmt.where(Project.priority == priority)
    rows = db.scalars(
        stmt.order_by(Project.created_at.desc()).offset(offset).limit(limit)
    ).all()
    return [_serialize_project(db, row) for row in rows]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ProjectOut:
    tags_csv = ",".join(sorted({t.strip() for t in payload.tags if t.strip()})) or None
    project = Project(
        workspace_id=ctx.workspace.id,
        owner_id=ctx.user.id,
        title=payload.title.strip(),
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        start_date=payload.start_date,
        deadline=payload.deadline,
        progress=payload.progress,
        manual_progress=payload.manual_progress,
        category=payload.category,
        tags_csv=tags_csv,
    )
    db.add(project)
    db.flush()

    db.add(
        ProjectMembership(
            workspace_id=ctx.workspace.id,
            project_id=project.id,
            user_id=ctx.user.id,
            role="owner",
        )
    )
    db.add(
        ProjectActivity(
            workspace_id=ctx.workspace.id,
            project_id=project.id,
            user_id=ctx.user.id,
            action="project.created",
            summary=f"Project '{project.title}' created.",
        )
    )
    record_audit_log(
        db,
        action="project.create",
        resource_type="project",
        resource_id=str(project.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created project '{project.title}'.",
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(db, project)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ProjectOut:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id, Project.workspace_id == ctx.workspace.id
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return _serialize_project(db, project)


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: uuid.UUID,
    payload: ProjectUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ProjectOut:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id, Project.workspace_id == ctx.workspace.id
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    updates = payload.model_dump(exclude_unset=True)
    tags = updates.pop("tags", None)
    archived = updates.pop("archived", None)
    for k, v in updates.items():
        if k == "title" and isinstance(v, str):
            v = v.strip()
        setattr(project, k, v)
    if tags is not None:
        project.tags_csv = ",".join(sorted({t.strip() for t in tags if t.strip()})) or None
    if archived is True:
        project.archived_at = utc_now()
    elif archived is False:
        project.archived_at = None

    db.add(
        ProjectActivity(
            workspace_id=ctx.workspace.id,
            project_id=project.id,
            user_id=ctx.user.id,
            action="project.updated",
            summary=f"Updated project '{project.title}'.",
        )
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(db, project)


@router.delete("/{project_id}", response_model=ProjectOut)
def archive_project(
    project_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ProjectOut:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id, Project.workspace_id == ctx.workspace.id
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    project.archived_at = utc_now()
    db.commit()
    db.refresh(project)
    return _serialize_project(db, project)


@router.get("/{project_id}/tasks", response_model=list[TaskOut])
def list_project_tasks(
    project_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[TaskOut]:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id, Project.workspace_id == ctx.workspace.id
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    rows = db.scalars(
        select(Task)
        .where(
            Task.project_id == project.id,
            Task.workspace_id == ctx.workspace.id,
            Task.archived_at.is_(None),
        )
        .order_by(Task.created_at.desc())
    ).all()
    return [_serialize_task(db, r) for r in rows]


@router.get("/{project_id}/activity", response_model=list[ProjectActivityOut])
def list_project_activity(
    project_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ProjectActivityOut]:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id, Project.workspace_id == ctx.workspace.id
        )
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    rows = db.scalars(
        select(ProjectActivity)
        .where(ProjectActivity.project_id == project.id)
        .order_by(ProjectActivity.created_at.desc())
        .limit(50)
    ).all()
    return [
        ProjectActivityOut(
            id=a.id,
            project_id=a.project_id,
            action=a.action,
            summary=a.summary,
            created_at=a.created_at,
        )
        for a in rows
    ]
