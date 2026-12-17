"""Workspace and membership schemas."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class WorkspaceCreate(BaseModel):
    """Payload to create a new isolated workspace."""

    name: str = Field(min_length=2, max_length=120)
    workspace_type: Literal["personal", "business", "team"] = "personal"


class WorkspaceOut(BaseModel):
    """Workspace detail with caller's role."""

    id: uuid.UUID
    name: str
    slug: str
    workspace_type: str
    role: str
    owner_id: uuid.UUID
    created_at: datetime


class MemberOut(BaseModel):
    """Workspace membership entry."""

    id: uuid.UUID
    user_id: uuid.UUID
    email: str
    full_name: str
    role: str
    created_at: datetime
