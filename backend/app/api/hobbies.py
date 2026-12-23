"""Gaming, PC Hardware, 3D Printing & Hobbies API endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, require_roles
from app.database.session import get_db
from app.models.hobbies import HobbyItem

router = APIRouter(prefix="/hobbies", tags=["hobbies"])


class HobbyCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    category: str = Field(default="gaming", pattern="^(gaming|hardware|3d_printing|hobby)$")
    platform_or_spec: str | None = Field(default=None, max_length=160)
    status: str = Field(default="active", pattern="^(wishlist|active|completed|paused)$")
    hours_or_count: int = Field(default=0, ge=0)
    notes: str | None = None


class HobbyUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, pattern="^(gaming|hardware|3d_printing|hobby)$")
    platform_or_spec: str | None = Field(default=None, max_length=160)
    status: str | None = Field(default=None, pattern="^(wishlist|active|completed|paused)$")
    hours_or_count: int | None = Field(default=None, ge=0)
    notes: str | None = None


class HobbyResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    title: str
    category: str
    platform_or_spec: str | None
    status: str
    hours_or_count: int
    notes: str | None
    created_at: datetime
    updated_at: datetime


@router.get("", response_model=list[HobbyResponse])
def list_hobbies(
    category: str | None = Query(default=None),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[HobbyResponse]:
    stmt = select(HobbyItem).where(
        HobbyItem.workspace_id == ctx.workspace.id, HobbyItem.archived_at.is_(None)
    )
    if category:
        stmt = stmt.where(HobbyItem.category == category)
    rows = db.scalars(stmt.order_by(HobbyItem.updated_at.desc())).all()
    return [HobbyResponse.model_validate(r, from_attributes=True) for r in rows]


@router.post("", response_model=HobbyResponse, status_code=status.HTTP_201_CREATED)
def create_hobby(
    payload: HobbyCreateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> HobbyResponse:
    row = HobbyItem(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        title=payload.title.strip(),
        category=payload.category,
        platform_or_spec=payload.platform_or_spec.strip() if payload.platform_or_spec else None,
        status=payload.status,
        hours_or_count=payload.hours_or_count,
        notes=payload.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return HobbyResponse.model_validate(row, from_attributes=True)


@router.patch("/{item_id}", response_model=HobbyResponse)
def update_hobby(
    item_id: uuid.UUID,
    payload: HobbyUpdateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> HobbyResponse:
    row = db.scalar(
        select(HobbyItem).where(
            HobbyItem.id == item_id, HobbyItem.workspace_id == ctx.workspace.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found.")
    for field in ("title", "category", "platform_or_spec", "status", "hours_or_count", "notes"):
        val = getattr(payload, field)
        if val is not None:
            setattr(row, field, val.strip() if isinstance(val, str) and field == "title" else val)
    db.commit()
    db.refresh(row)
    return HobbyResponse.model_validate(row, from_attributes=True)


@router.delete("/{item_id}")
def delete_hobby(
    item_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    row = db.scalar(
        select(HobbyItem).where(
            HobbyItem.id == item_id, HobbyItem.workspace_id == ctx.workspace.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}
