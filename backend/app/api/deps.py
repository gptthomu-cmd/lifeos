"""Shared API dependencies for authentication, workspace authorization, and auditing."""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

from fastapi import Depends, Header, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_access_token, hash_token
from app.database.session import get_db
from app.models.identity import Membership, User, UserSession, Workspace
from app.models.system import AuditLog


@dataclass
class AuthContext:
    """Authenticated user and validated session."""

    user: User
    session: UserSession


@dataclass
class WorkspaceContext:
    """Authenticated user verified against a specific workspace membership."""

    user: User
    workspace: Workspace
    membership: Membership


def _extract_token(request: Request) -> str | None:
    """Extract JWT from Authorization Bearer header or HttpOnly session cookie."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.removeprefix("Bearer ").strip()
        if token:
            return token
    settings = get_settings()
    cookie_val = request.cookies.get(settings.session_cookie_name)
    return cookie_val.strip() if cookie_val else None


def get_auth_context(
    request: Request,
    db: Session = Depends(get_db),
) -> AuthContext:
    """Verify JWT and confirm the bound server-side session is active and unrevoked."""
    token = _extract_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(token)
    user_id_raw = payload.get("sub")
    session_id_raw = payload.get("sid")
    if not user_id_raw or not session_id_raw:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token.",
        )

    try:
        user_uuid = uuid.UUID(str(user_id_raw))
        session_uuid = uuid.UUID(str(session_id_raw))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token identifiers.",
        ) from exc

    session_row = db.scalar(
        select(UserSession).where(
            UserSession.id == session_uuid,
            UserSession.user_id == user_uuid,
            UserSession.token_hash == hash_token(token),
        )
    )
    now = datetime.now(timezone.utc)
    if not session_row or session_row.revoked_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session is invalid or has been signed out.",
        )
    expires_at = session_row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired. Please sign in again.",
        )

    user = db.scalar(select(User).where(User.id == user_uuid))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive or unavailable.",
        )

    return AuthContext(user=user, session=session_row)


def get_current_user(auth: AuthContext = Depends(get_auth_context)) -> User:
    """Return the currently authenticated user."""
    return auth.user


def resolve_workspace_id(
    workspace_id: uuid.UUID | None = Query(default=None),
    x_workspace_id: str | None = Header(default=None, alias="X-Workspace-Id"),
) -> uuid.UUID:
    """Require a valid workspace UUID from query parameter or X-Workspace-Id header."""
    if workspace_id is not None:
        return workspace_id
    if x_workspace_id:
        try:
            return uuid.UUID(x_workspace_id.strip())
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid X-Workspace-Id header UUID.",
            ) from exc
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="workspace_id query parameter or X-Workspace-Id header is required.",
    )


def get_workspace_context(
    workspace_id: uuid.UUID = Depends(resolve_workspace_id),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkspaceContext:
    """Verify the authenticated user is a member of the requested workspace."""
    membership = db.scalar(
        select(Membership).where(
            Membership.workspace_id == workspace_id,
            Membership.user_id == user.id,
        )
    )
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this workspace.",
        )

    workspace = db.scalar(select(Workspace).where(Workspace.id == workspace_id))
    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found.",
        )

    return WorkspaceContext(user=user, workspace=workspace, membership=membership)


def require_roles(*allowed_roles: str):
    """Dependency factory enforcing workspace role membership."""

    def _checker(ctx: WorkspaceContext = Depends(get_workspace_context)) -> WorkspaceContext:
        if ctx.membership.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires one of roles: {', '.join(allowed_roles)}.",
            )
        return ctx

    return _checker


def record_audit_log(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    user_id: uuid.UUID | None = None,
    workspace_id: uuid.UUID | None = None,
    detail: str | None = None,
) -> None:
    """Append an audit log record within the current transaction."""
    db.add(
        AuditLog(
            workspace_id=workspace_id,
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            detail=detail,
        )
    )
