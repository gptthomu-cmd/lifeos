"""Netflix-style sub-profiles API under a primary authenticated account."""

from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_auth_context, record_audit_log
from app.core.security import hash_password, verify_password
from app.database.session import get_db
from app.models.identity import SubProfile

router = APIRouter(prefix="/profiles", tags=["profiles"])


class ProfileCreateRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=80)
    avatar_color: str = Field(default="#14B8A6", max_length=16)
    profile_role: str = Field(default="secondary", pattern="^(secondary|restricted)$")
    pin: str | None = Field(default=None, min_length=4, max_length=12)


class ProfileSelectRequest(BaseModel):
    pin: str | None = None


class ProfileOut(BaseModel):
    id: uuid.UUID
    display_name: str
    avatar_color: str
    profile_role: str
    is_primary: bool
    has_pin: bool
    created_at: datetime


class ProfileListResponse(BaseModel):
    active_profile_id: uuid.UUID | None
    profiles: list[ProfileOut]


def _to_out(p: SubProfile) -> ProfileOut:
    return ProfileOut(
        id=p.id,
        display_name=p.display_name,
        avatar_color=p.avatar_color,
        profile_role=p.profile_role,
        is_primary=p.is_primary,
        has_pin=bool(p.pin_hash),
        created_at=p.created_at,
    )


def _ensure_primary_profile(db: Session, ctx: AuthContext) -> list[SubProfile]:
    rows = db.scalars(
        select(SubProfile)
        .where(SubProfile.owner_user_id == ctx.user.id)
        .order_by(SubProfile.is_primary.desc(), SubProfile.created_at.asc())
    ).all()
    if not rows:
        primary = SubProfile(
            owner_user_id=ctx.user.id,
            display_name=ctx.user.full_name,
            avatar_color="#22D3EE",
            profile_role="primary",
            is_primary=True,
        )
        db.add(primary)
        db.flush()
        if ctx.session.active_profile_id is None:
            ctx.session.active_profile_id = primary.id
        db.commit()
        db.refresh(primary)
        return [primary]
    if ctx.session.active_profile_id is None:
        ctx.session.active_profile_id = rows[0].id
        db.commit()
    return list(rows)


@router.get("", response_model=ProfileListResponse)
def list_profiles(
    ctx: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> ProfileListResponse:
    rows = _ensure_primary_profile(db, ctx)
    return ProfileListResponse(
        active_profile_id=ctx.session.active_profile_id,
        profiles=[_to_out(r) for r in rows],
    )


@router.post("", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(
    payload: ProfileCreateRequest,
    ctx: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> ProfileOut:
    existing = _ensure_primary_profile(db, ctx)
    if len(existing) >= 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum of 8 profiles per main account reached.",
        )
    row = SubProfile(
        owner_user_id=ctx.user.id,
        display_name=payload.display_name.strip(),
        avatar_color=payload.avatar_color.strip(),
        profile_role=payload.profile_role,
        pin_hash=hash_password(payload.pin) if payload.pin else None,
        is_primary=False,
    )
    db.add(row)
    db.flush()
    record_audit_log(
        db,
        action="auth.profile.created",
        resource_type="sub_profile",
        resource_id=str(row.id),
        user_id=ctx.user.id,
        detail=f"Created secondary profile '{row.display_name}'",
    )
    db.commit()
    db.refresh(row)
    return _to_out(row)


@router.post("/{profile_id}/select", response_model=ProfileOut)
def select_profile(
    profile_id: uuid.UUID,
    payload: ProfileSelectRequest,
    ctx: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> ProfileOut:
    row = db.scalar(
        select(SubProfile).where(
            SubProfile.id == profile_id, SubProfile.owner_user_id == ctx.user.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
    if row.pin_hash:
        if not payload.pin or not verify_password(payload.pin, row.pin_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid profile PIN.",
            )
    ctx.session.active_profile_id = row.id
    record_audit_log(
        db,
        action="auth.profile.switched",
        resource_type="sub_profile",
        resource_id=str(row.id),
        user_id=ctx.user.id,
        detail=f"Switched active session profile to '{row.display_name}'",
    )
    db.commit()
    return _to_out(row)


@router.delete("/{profile_id}")
def delete_profile(
    profile_id: uuid.UUID,
    ctx: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    row = db.scalar(
        select(SubProfile).where(
            SubProfile.id == profile_id, SubProfile.owner_user_id == ctx.user.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
    if row.is_primary:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Primary profile cannot be deleted.",
        )
    if ctx.session.active_profile_id == row.id:
        primary = db.scalar(
            select(SubProfile).where(
                SubProfile.owner_user_id == ctx.user.id, SubProfile.is_primary.is_(True)
            )
        )
        ctx.session.active_profile_id = primary.id if primary else None
    db.delete(row)
    db.commit()
    return {"status": "deleted"}
