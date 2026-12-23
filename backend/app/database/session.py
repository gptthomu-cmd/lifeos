"""SQLAlchemy engine and session lifecycle."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def _normalize_sqlite_url(url: str) -> str:
    """Normalize SQLite relative paths and Supabase/Postgres URLs for psycopg v3."""
    if url.startswith("sqlite:///./"):
        backend_dir = Path(__file__).resolve().parents[2]
        rel = url.removeprefix("sqlite:///./")
        db_path = (backend_dir / rel).resolve()
        return f"sqlite:///{db_path.as_posix()}"
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url.removeprefix("postgres://")
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    return url


def build_engine(database_url: str | None = None) -> Engine:
    """Construct a SQLAlchemy engine for either PostgreSQL or SQLite."""
    settings = get_settings()
    raw_url = database_url or settings.database_url
    url = _normalize_sqlite_url(raw_url)
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    eng = create_engine(url, pool_pre_ping=True, connect_args=connect_args)

    if url.startswith("sqlite"):

        @event.listens_for(eng, "connect")
        def _enable_sqlite_fk(dbapi_conn, _connection_record) -> None:
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return eng


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency providing a scoped database session."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def check_database_connection() -> str:
    """Verify database connectivity and return engine dialect label."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return f"connected ({engine.dialect.name})"
    except Exception as exc:
        return f"error ({type(exc).__name__})"
