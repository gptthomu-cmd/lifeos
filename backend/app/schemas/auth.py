"""Authentication and session request/response schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    """Payload to register a new user account."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    """Payload to authenticate an existing user."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class WorkspaceSummary(BaseModel):
    """Authorized workspace summary returned with user session."""

    id: uuid.UUID
    name: str
    slug: str
    workspace_type: str
    role: str
    created_at: datetime


class UserOut(BaseModel):
    """Safe public user representation (never exposes password_hash)."""

    id: uuid.UUID
    email: str
    full_name: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    """Returned after register, login, or /me inspection."""

    access_token: str | None = None
    token_type: str = "bearer"
    expires_at: datetime | None = None
    user: UserOut
    workspaces: list[WorkspaceSummary]
