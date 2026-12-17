"""Health and readiness endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import get_settings
from app.database.session import check_database_connection

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """Structured health check response."""

    status: str
    service: str
    version: str
    stage: str
    environment: str
    timestamp: str
    database: str
    ai_gateway: str


@router.get("/health", response_model=HealthResponse, summary="Backend health check")
def health_check() -> HealthResponse:
    """Return live backend status and verified database readiness."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=f"{settings.app_name} API",
        version=settings.app_version,
        stage="Stage 3 - Auth & Database",
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc).isoformat(),
        database=check_database_connection(),
        ai_gateway="not_configured (scheduled for Stage 6)",
    )
