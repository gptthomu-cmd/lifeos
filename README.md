# THOMU Life OS (`v1.0`)

**YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.**

AI-powered Personal + Business Operating System built as a clean modular monolith using **Next.js (TypeScript + Tailwind CSS)** on the frontend and **Python FastAPI + SQLAlchemy + Alembic** on the backend.

## Current Status

- **Completed Milestones:** Stages 1–10 (`v1.0` core platform implemented & verified locally with SQLite + full Alembic migrations; ready for PostgreSQL migration on Ubuntu).
- **Documentation Hub:**
  - [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — Beginner step-by-step startup & module tour
  - [docs/PROGRESS.md](docs/PROGRESS.md) & [docs/ROADMAP.md](docs/ROADMAP.md) — Stage checklist & release status
  - [docs/COMPLETE_ARCHITECTURE.md](docs/COMPLETE_ARCHITECTURE.md) — Modular monolith & DB schema map
  - [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — Auth, workspace isolation, AI guardrails & secret hygiene
  - [docs/DEPLOYMENT_UBUNTU.md](docs/DEPLOYMENT_UBUNTU.md) — Switching to PostgreSQL + Ollama + Tailscale on Ubuntu
  - [docs/BACKUP_AND_RECOVERY.md](docs/BACKUP_AND_RECOVERY.md) — `pg_dump` automation & restore verification drills
  - Stage Guides: [Stage 2](docs/STAGE_2.md) | [Stage 4](docs/STAGE_4.md) | [Stage 5](docs/STAGE_5_FINANCE.md) | [Stage 6](docs/STAGE_6_LOCAL_AI.md) | [Stage 7](docs/STAGE_7_AUTOMATION.md) | [Stage 8](docs/STAGE_8_BUSINESS_OS.md) | [Stage 9](docs/STAGE_9_SECOND_BRAIN.md) | [Stage 10](docs/STAGE_10_INTELLIGENCE.md)

## Quick Start (Windows PowerShell)

### 1. Environment Setup
If `.env` does not exist yet at the repository root:
```powershell
Copy-Item .env.example .env
```
By default on Windows, `.env` uses local SQLite (`sqlite:///./thomu_life_os.db`) so everything runs without installing PostgreSQL locally. When deploying to Ubuntu, update `DATABASE_URL` to PostgreSQL as shown in [docs/DEPLOYMENT_UBUNTU.md](docs/DEPLOYMENT_UBUNTU.md).

### 2. Backend Setup & Run (`backend/`)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Run backend automated tests (Stages 3–10):
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

### 3. Frontend Setup & Run (`apps/web/`)
Open a **second** PowerShell terminal:
```powershell
cd apps\web
npm install
npm run dev
```
Open `http://localhost:3000` in your browser (`next.config.ts` proxies `/api/v1/*` directly to `127.0.0.1:8000` for same-origin cookie security).
