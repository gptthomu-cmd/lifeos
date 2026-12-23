"""Alembic environment configuration loading THOMU Life OS models and URL."""

from __future__ import annotations

from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool

from app.core.config import get_settings
from app.database.base import Base
from app.database.session import _normalize_sqlite_url
from app.models import ai as _ai_models  # noqa: F401
from app.models import automation as _automation_models  # noqa: F401
from app.models import business as _business_models  # noqa: F401
from app.models import finance as _finance_models  # noqa: F401
from app.models import hobbies as _hobbies_models  # noqa: F401
from app.models import identity as _identity_models  # noqa: F401
from app.models import intelligence as _intelligence_models  # noqa: F401
from app.models import knowledge as _knowledge_models  # noqa: F401
from app.models import productivity as _productivity_models  # noqa: F401
from app.models import second_brain as _second_brain_models  # noqa: F401
from app.models import system as _system_models  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def get_url() -> str:
    """Resolve database URL from application settings."""
    return _normalize_sqlite_url(get_settings().database_url)


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    context.configure(
        url=get_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=get_url().startswith("sqlite"),
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    from sqlalchemy import create_engine

    url = get_url()
    connectable = create_engine(url, poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            render_as_batch=url.startswith("sqlite"),
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
