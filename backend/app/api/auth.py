"""Authentication endpoints: register, login, logout, and session inspection."""

from __future__ import annotations

import json
import os
import re
import secrets
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_auth_context, record_audit_log
from app.core.config import get_settings
from app.core.security import (
    auth_rate_limiter,
    create_access_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.database.session import get_db
from app.models.identity import Membership, User, UserSession, Workspace
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserOut,
    WorkspaceSummary,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "workspace"
    return f"{base[:48]}-{uuid.uuid4().hex[:8]}"


def _load_user_workspaces(db: Session, user_id: uuid.UUID) -> list[WorkspaceSummary]:
    rows = db.execute(
        select(Workspace, Membership.role)
        .join(Membership, Membership.workspace_id == Workspace.id)
        .where(Membership.user_id == user_id)
        .order_by(Workspace.created_at.asc())
    ).all()
    return [
        WorkspaceSummary(
            id=ws.id,
            name=ws.name,
            slug=ws.slug,
            workspace_type=ws.workspace_type,
            role=role,
            created_at=ws.created_at,
        )
        for ws, role in rows
    ]


def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.app_env == "production",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


def _issue_session(
    db: Session,
    *,
    user: User,
    request: Request,
    response: Response,
) -> tuple[str, datetime]:
    session_id = uuid.uuid4()
    token, expires_at = create_access_token(
        user_id=str(user.id), session_id=str(session_id)
    )
    session_row = UserSession(
        id=session_id,
        user_id=user.id,
        token_hash=hash_token(token),
        user_agent=(request.headers.get("User-Agent") or "")[:255] or None,
        ip_address=request.client.host if request.client else None,
        expires_at=expires_at,
    )
    db.add(session_row)
    _set_session_cookie(response, token)
    return token, expires_at


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register user and provision isolated Personal & Business workspaces",
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Create a user account plus separate Personal and Business workspaces."""
    auth_rate_limiter.check(request, scope="register")
    normalized_email = payload.email.strip().lower()

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    db.flush()

    personal_ws = Workspace(
        name="Personal Workspace",
        slug=_slugify(f"{user.full_name}-personal"),
        workspace_type="personal",
        owner_id=user.id,
    )
    business_ws = Workspace(
        name="Business Workspace",
        slug=_slugify(f"{user.full_name}-business"),
        workspace_type="business",
        owner_id=user.id,
    )
    db.add_all([personal_ws, business_ws])
    db.flush()

    db.add_all(
        [
            Membership(workspace_id=personal_ws.id, user_id=user.id, role="owner"),
            Membership(workspace_id=business_ws.id, user_id=user.id, role="owner"),
        ]
    )

    token, expires_at = _issue_session(
        db, user=user, request=request, response=response
    )
    record_audit_log(
        db,
        action="auth.register",
        resource_type="user",
        resource_id=str(user.id),
        user_id=user.id,
        detail="Registered user with Personal and Business workspaces.",
    )
    db.commit()
    db.refresh(user)

    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_active=user.is_active,
            created_at=user.created_at,
        ),
        workspaces=_load_user_workspaces(db, user.id),
    )


@router.post("/login", response_model=AuthResponse, summary="Sign in with email and password")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Authenticate user credentials and create a tracked session."""
    auth_rate_limiter.check(request, scope="login")
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled.",
        )

    token, expires_at = _issue_session(
        db, user=user, request=request, response=response
    )
    record_audit_log(
        db,
        action="auth.login",
        resource_type="session",
        user_id=user.id,
        detail="User signed in.",
    )
    db.commit()

    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_active=user.is_active,
            created_at=user.created_at,
        ),
        workspaces=_load_user_workspaces(db, user.id),
    )


class SupabaseOAuthRequest(BaseModel):
    access_token: str = Field(min_length=16)


@router.post(
    "/supabase-oauth",
    response_model=AuthResponse,
    summary="Verify Supabase OAuth token (Google) and issue a Life OS session",
)
def supabase_oauth(
    payload: SupabaseOAuthRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Verify a Supabase Auth JWT with Supabase and create/sync the local User & session."""
    auth_rate_limiter.check(request, scope="login")
    supabase_url = os.getenv(
        "SUPABASE_URL",
        os.getenv("NEXT_PUBLIC_SUPABASE_URL", "https://hyvvalfwyicckoyraqrc.supabase.co"),
    ).rstrip("/")
    supabase_key = os.getenv(
        "SUPABASE_ANON_KEY",
        os.getenv(
            "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
            "sb_publishable_jhE-8M9gnW-XD_OCSI7pfg_43Qx_K5H",
        ),
    )

    req = urllib.request.Request(
        f"{supabase_url}/auth/v1/user",
        headers={
            "Authorization": f"Bearer {payload.access_token}",
            "apikey": supabase_key,
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            supa_user = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Google/Supabase OAuth session.",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to verify OAuth session with Supabase.",
        )

    raw_email = (supa_user.get("email") or "").strip().lower()
    if not raw_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account did not provide a verified email address.",
        )

    meta = supa_user.get("user_metadata") or {}
    full_name = (
        meta.get("full_name")
        or meta.get("name")
        or raw_email.split("@")[0]
    ).strip()[:80]

    user = db.scalar(select(User).where(User.email == raw_email))
    if not user:
        user = User(
            email=raw_email,
            full_name=full_name,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            is_active=True,
        )
        db.add(user)
        db.flush()

        personal_ws = Workspace(
            name="Personal Workspace",
            slug=_slugify(f"{user.full_name}-personal"),
            workspace_type="personal",
            owner_id=user.id,
        )
        business_ws = Workspace(
            name="Business Workspace",
            slug=_slugify(f"{user.full_name}-business"),
            workspace_type="business",
            owner_id=user.id,
        )
        db.add_all([personal_ws, business_ws])
        db.flush()
        db.add_all(
            [
                Membership(workspace_id=personal_ws.id, user_id=user.id, role="owner"),
                Membership(workspace_id=business_ws.id, user_id=user.id, role="owner"),
            ]
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled.",
        )

    token, expires_at = _issue_session(
        db, user=user, request=request, response=response
    )
    record_audit_log(
        db,
        action="auth.login.google",
        resource_type="session",
        user_id=user.id,
        detail="User signed in via Google / Supabase OAuth.",
    )
    db.commit()
    db.refresh(user)

    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_active=user.is_active,
            created_at=user.created_at,
        ),
        workspaces=_load_user_workspaces(db, user.id),
    )


@router.post("/logout", summary="Revoke current session and sign out")
def logout(
    response: Response,
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Invalidate the current server-side session and clear cookie."""
    auth.session.revoked_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        action="auth.logout",
        resource_type="session",
        resource_id=str(auth.session.id),
        user_id=auth.user.id,
        detail="Session revoked on sign out.",
    )
    db.commit()

    settings = get_settings()
    response.delete_cookie(key=settings.session_cookie_name, path="/")
    return {"status": "signed_out"}


@router.get("/me", response_model=AuthResponse, summary="Get authenticated user and workspaces")
def get_me(
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Return current authenticated user profile and authorized workspaces."""
    user = auth.user
    return AuthResponse(
        user=UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            is_active=user.is_active,
            created_at=user.created_at,
        ),
        workspaces=_load_user_workspaces(db, user.id),
    )
