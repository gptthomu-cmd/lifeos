"""FastAPI entrypoint for THOMU Life OS."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.health import router as health_router
from app.api.notifications import router as notifications_router
from app.api.workspaces import router as workspaces_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=f"{settings.app_name} API",
    version=settings.app_version,
    description="Modular monolith backend for THOMU Life OS.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(workspaces_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")


@app.get("/", summary="Root service info")
def read_root() -> dict[str, str]:
    """Provide a simple welcome payload pointing to the health and docs endpoints."""
    return {
        "service": f"{settings.app_name} API",
        "version": settings.app_version,
        "health": "/api/v1/health",
        "docs": "/docs",
    }
