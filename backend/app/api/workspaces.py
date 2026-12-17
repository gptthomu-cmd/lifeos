"""Workspace management and membership endpoints."""

from __future__ import annotations

import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import (
    WorkspaceContext,
    get_current_user,
    get_workspace_context,
    record_audit_log,
)
from app.database.session import get_db
from app.models.identity import Membership, User, Workspace
from app.schemas.business import InviteMemberRequest
from app.schemas.workspace import MemberOut, WorkspaceCreate, WorkspaceOut

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


def _slugify(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "workspace"
    return f"{base[:48]}-{uuid.uuid4().hex[:8]}"


@router.get("", response_model=list[WorkspaceOut], summary="List authorized workspaces")
def list_workspaces(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[WorkspaceOut]:
    """Return only workspaces where the authenticated user holds a membership."""
    rows = db.execute(
        select(Workspace, Membership.role)
        .join(Membership, Membership.workspace_id == Workspace.id)
        .where(Membership.user_id == user.id)
        .order_by(Workspace.created_at.asc())
    ).all()
    return [
        WorkspaceOut(
            id=ws.id,
            name=ws.name,
            slug=ws.slug,
            workspace_type=ws.workspace_type,
            role=role,
            owner_id=ws.owner_id,
            created_at=ws.created_at,
        )
        for ws, role in rows
    ]


@router.post(
    "",
    response_model=WorkspaceOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new workspace",
)
def create_workspace(
    payload: WorkspaceCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkspaceOut:
    """Create a new workspace and grant the creator owner membership."""
    ws = Workspace(
        name=payload.name.strip(),
        slug=_slugify(payload.name),
        workspace_type=payload.workspace_type,
        owner_id=user.id,
    )
    db.add(ws)
    db.flush()

    membership = Membership(workspace_id=ws.id, user_id=user.id, role="owner")
    db.add(membership)
    record_audit_log(
        db,
        action="workspace.create",
        resource_type="workspace",
        resource_id=str(ws.id),
        user_id=user.id,
        workspace_id=ws.id,
        detail=f"Created {ws.workspace_type} workspace '{ws.name}'.",
    )
    db.commit()
    db.refresh(ws)

    return WorkspaceOut(
        id=ws.id,
        name=ws.name,
        slug=ws.slug,
        workspace_type=ws.workspace_type,
        role="owner",
        owner_id=ws.owner_id,
        created_at=ws.created_at,
    )


@router.get(
    "/{workspace_id}/members",
    response_model=list[MemberOut],
    summary="List members of an authorized workspace",
)
def list_workspace_members(
    workspace_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MemberOut]:
    """Verify membership on workspace_id before returning member list."""
    caller_membership = db.scalar(
        select(Membership).where(
            Membership.workspace_id == workspace_id,
            Membership.user_id == user.id,
        )
    )
    if not caller_membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this workspace.",
        )

    rows = db.execute(
        select(Membership, User)
        .join(User, User.id == Membership.user_id)
        .where(Membership.workspace_id == workspace_id)
        .order_by(Membership.created_at.asc())
    ).all()
    return [
        MemberOut(
            id=mem.id,
            user_id=member_user.id,
            email=member_user.email,
            full_name=member_user.full_name,
            role=mem.role,
            created_at=mem.created_at,
        )
        for mem, member_user in rows
    ]


@router.post(
    "/{workspace_id}/members",
    response_model=MemberOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add an existing user to a workspace (owner/admin only)",
)
def add_workspace_member(
    workspace_id: uuid.UUID,
    payload: InviteMemberRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MemberOut:
    """Enforce owner/admin role before adding a workspace member."""
    caller = db.scalar(
        select(Membership).where(
            Membership.workspace_id == workspace_id,
            Membership.user_id == user.id,
        )
    )
    if not caller or caller.role not in {"owner", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only workspace owners or admins can manage team memberships.",
        )

    target_user = db.scalar(
        select(User).where(User.email == payload.email.strip().lower())
    )
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user account not found.")

    existing = db.scalar(
        select(Membership).where(
            Membership.workspace_id == workspace_id,
            Membership.user_id == target_user.id,
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="User is already a workspace member.")

    mem = Membership(
        workspace_id=workspace_id, user_id=target_user.id, role=payload.role
    )
    db.add(mem)
    record_audit_log(
        db,
        action="workspace.member_add",
        resource_type="membership",
        resource_id=str(target_user.id),
        user_id=user.id,
        workspace_id=workspace_id,
        detail=f"Added {target_user.email} as {payload.role}.",
    )
    db.commit()
    db.refresh(mem)
    return MemberOut(
        id=mem.id,
        user_id=target_user.id,
        email=target_user.email,
        full_name=target_user.full_name,
        role=mem.role,
        created_at=mem.created_at,
    )


@router.get("/current/audit-logs", summary="List recent workspace audit logs")
def get_workspace_audit_logs(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    """Return recent audit events for the authorized workspace (owner/admin only)."""
    from app.models.system import AuditLog
    from app.schemas.system import AuditLogOut

    if ctx.membership.role not in {"owner", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only workspace owners or admins can inspect audit logs.",
        )

    logs = db.scalars(
        select(AuditLog)
        .where(AuditLog.workspace_id == ctx.workspace.id)
        .order_by(AuditLog.created_at.desc())
        .limit(50)
    ).all()
    return [
        AuditLogOut(
            id=log.id,
            workspace_id=log.workspace_id,
            user_id=log.user_id,
            action=log.action,
            resource_type=log.resource_type,
            resource_id=log.resource_id,
            detail=log.detail,
            created_at=log.created_at,
        )
        for log in logs
    ]
