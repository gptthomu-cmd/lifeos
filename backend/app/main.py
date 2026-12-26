"""FastAPI entrypoint for THOMU Life OS."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.ai import router as ai_router
from app.api.auth import router as auth_router
from app.api.automations import router as automations_router
from app.api.business import router as business_router
from app.api.calendar import router as calendar_router
from app.api.dashboard import router as dashboard_router
from app.api.finance import router as finance_router
from app.api.goals import router as goals_router
from app.api.habits import router as habits_router
from app.api.health import router as health_router
from app.api.hobbies import router as hobbies_router
from app.api.intelligence import router as intelligence_router
from app.api.knowledge import router as knowledge_router
from app.api.notes import journal_router, notes_router
from app.api.notifications import router as notifications_router
from app.api.profiles import router as profiles_router
from app.api.projects import router as projects_router
from app.api.tasks import router as tasks_router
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


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach baseline security headers and prevent caching of auth/finance APIs."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith(("/api/v1/auth", "/api/v1/finance", "/api/v1/profiles")):
        response.headers.setdefault("Cache-Control", "no-store")
    return response

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(workspaces_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
app.include_router(goals_router, prefix="/api/v1")
app.include_router(habits_router, prefix="/api/v1")
app.include_router(calendar_router, prefix="/api/v1")
app.include_router(notes_router, prefix="/api/v1")
app.include_router(journal_router, prefix="/api/v1")
app.include_router(projects_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(finance_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")
app.include_router(automations_router, prefix="/api/v1")
app.include_router(business_router, prefix="/api/v1")
app.include_router(knowledge_router, prefix="/api/v1")
app.include_router(intelligence_router, prefix="/api/v1")
app.include_router(hobbies_router, prefix="/api/v1")
app.include_router(profiles_router, prefix="/api/v1")


@app.get("/", summary="Root service info")
def read_root() -> dict[str, str]:
    """Provide a simple welcome payload pointing to the health and docs endpoints."""
    return {
        "service": f"{settings.app_name} API",
        "version": settings.app_version,
        "health": "/api/v1/health",
        "docs": "/docs",
    }
