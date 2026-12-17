"""SQLAlchemy DeclarativeBase and shared column mixins."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Uuid
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def utc_now() -> datetime:
    """Return timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    """Shared SQLAlchemy base for all THOMU Life OS models."""


class TimestampMixin:
    """Standard UTC created_at / updated_at timestamps."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


def new_uuid() -> uuid.UUID:
    """Generate a new UUID4 primary key."""
    return uuid.uuid4()


def uuid_pk() -> Mapped[uuid.UUID]:
    """Reusable UUID primary key column."""
    return mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
