"""Health and readiness endpoints."""

from datetime import datetime, timezone
import math

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import check_database_connection, get_db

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


class PublicUniverseDot(BaseModel):
    """Anonymous 3D dot representing a real Life OS item for public 3D visualizations."""

    id: str
    kind: str
    color: str
    position: list[float]


class PublicUniverseDotsResponse(BaseModel):
    """Privacy-safe aggregate counts and 3D dot coordinates from Supabase."""

    source: str
    app_url: str
    counts: dict[str, int]
    total_dots: int
    dots: list[PublicUniverseDot]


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


@router.get(
    "/public/universe-dots",
    response_model=PublicUniverseDotsResponse,
    summary="Privacy-safe 3D dot telemetry for personal-webby",
)
def public_universe_dots(
    response: Response,
    db: Session = Depends(get_db),
) -> PublicUniverseDotsResponse:
    """Return non-sensitive counts and 3D orbital dots for external 3D universes."""
    response.headers["Access-Control-Allow-Origin"] = "*"

    table_specs = [
        ("tasks", "tasks", "#22D3EE", 2.9),
        ("goals", "goals", "#D6B56D", 3.4),
        ("projects", "projects", "#14B8A6", 3.1),
        ("habits", "habits", "#22C55E", 2.5),
        ("notes", "notes", "#38BDF8", 3.7),
        ("documents", "documents", "#A78BFA", 4.0),
        ("hobbies", "hobby_items", "#F59E0B", 4.2),
    ]

    counts: dict[str, int] = {}
    for key, table, _, _ in table_specs:
        try:
            cnt = db.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar() or 0
        except Exception:
            cnt = 0
        counts[key] = int(cnt)

    # Generate deterministic 3D orbital dots (cap at 180 for smooth 60fps WebGL;
    # ensure at least a baseline cluster per category if DB is fresh)
    dots: list[PublicUniverseDot] = []
    idx = 0
    for key, _, color, base_radius in table_specs:
        n = min(max(counts[key], 3), 36)
        for j in range(n):
            phi = math.acos(1 - (2 * (idx + 0.5)) / 120)
            theta = math.pi * (1 + math.sqrt(5)) * idx + (j * 0.15)
            r = base_radius + (j % 3) * 0.28
            x = round(r * math.sin(phi) * math.cos(theta), 3)
            y = round(r * math.sin(phi) * math.sin(theta) * 0.72, 3)
            z = round(r * math.cos(phi), 3)
            dots.append(
                PublicUniverseDot(
                    id=f"{key}-{j}",
                    kind=key,
                    color=color,
                    position=[x, y, z],
                )
            )
            idx += 1

    return PublicUniverseDotsResponse(
        source="THOMU Life OS (Supabase PostgreSQL)",
        app_url="https://lifeos-ebon-delta.vercel.app/universe",
        counts=counts,
        total_dots=sum(counts.values()),
        dots=dots,
    )
