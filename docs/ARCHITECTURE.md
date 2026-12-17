# THOMU Life OS — Architecture Overview

## 1. Architectural Approach

THOMU Life OS is designed as a **modular monolith** with a decoupled web client:

- **Frontend (`apps/web`)**: Next.js (App Router) + React + TypeScript + Tailwind CSS. Hosted on Vercel in production, communicating with the backend over HTTPS (via Tailscale/private reverse proxy in production, `http://127.0.0.1:8000` in local development).
- **Backend (`backend`)**: Python + FastAPI + Pydantic. Serves versioned REST endpoints under `/api/v1/*`, enforces input validation, authentication, and workspace-level isolation.
- **Database (Stage 3+)**: PostgreSQL with SQLAlchemy + Alembic migrations. Every workspace-owned record carries a `workspace_id` to strictly separate Personal and Business data.
- **AI Gateway (Stage 6+)**: Provider-independent gateway defaulting to local Ollama (`qwen` family) with optional cloud providers and explicit user approval before write actions.

## 2. Stage 1 Runtime Flow

```text
Browser (http://localhost:3000)
   │
   │  GET http://127.0.0.1:8000/api/v1/health
   ▼
FastAPI Backend (127.0.0.1:8000)
   └── Returns JSON health & service metadata
```

## 3. Planned Database Domains (Stage 3–6)

- **Identity**: `users`, `sessions`, `workspaces`, `memberships`
- **Productivity**: `tasks`, `task_dependencies`, `goals`, `milestones`, `habits`, `habit_logs`, `calendar_events`, `projects`
- **Knowledge**: `notes`, `tags`, `note_tags`
- **Finance**: `financial_accounts`, `transactions`, `categories`, `budgets`, `savings_goals`
- **AI**: `ai_conversations`, `ai_messages`, `ai_tool_runs`, `ai_memory_items`
- **System**: `audit_logs`, `notifications`, `file_objects`
