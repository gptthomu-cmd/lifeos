"""Health and Stage 1 readiness endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import get_settings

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
    """Return live backend status and honest readiness for upcoming stages."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=f"{settings.app_name} API",
        version=settings.app_version,
        stage="Stage 1 - Foundation",
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc).isoformat(),
        database="not_configured (scheduled for Stage 3)",
        ai_gateway="not_configured (scheduled for Stage 6)",
    )
