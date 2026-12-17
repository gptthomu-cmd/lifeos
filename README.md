# THOMU Life OS

**YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.**

AI-powered Personal + Business Operating System built as a modular monolith with a Next.js frontend and a FastAPI backend.

## Current Status

- **Active Stage:** Stage 2 — Design System, Responsive Sidebar, Navigation & Command Centre Dashboard (`v0.2.0`)
- See [docs/STAGE_2.md](docs/STAGE_2.md) for Stage 2 implementation details.
- See [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) and [docs/COMPONENTS.md](docs/COMPONENTS.md) for UI tokens and reusable components.
- See [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/ROADMAP.md](docs/ROADMAP.md) for the stage-by-stage checklist.
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture and system design notes.

## Prerequisites (Stage 1)

- **Git** (`2.54.0` verified)
- **Node.js** (`v24.17.0` verified) + **npm** (`11.13.0` verified)
- **Python 3.11** (`3.11.15` verified via `uv` / `py`)
- **uv** (`0.11.25` verified) — recommended Python environment & package manager on Windows

> **Note for later stages:** PostgreSQL / Docker (Stage 3) and Ollama (Stage 6) are not required for Stage 1.

## Project Structure (Stage 1)

```text
planner/
├── apps/
│   └── web/               # Next.js + TypeScript + Tailwind CSS frontend
├── backend/
│   ├── app/
│   │   ├── api/           # API route handlers (health check)
│   │   ├── core/          # App configuration & settings
│   │   └── main.py        # FastAPI entrypoint
│   └── requirements.txt   # Pinned Python dependencies
├── docs/
│   ├── ARCHITECTURE.md    # System architecture & database roadmap
│   └── PROGRESS.md        # Stage-by-stage development checklist
├── .env.example           # Environment variable template
├── .gitignore
└── README.md
```

## Setup & Run Instructions (Windows PowerShell)

### 1. Environment Variables

Copy `.env.example` to `.env` at the repository root, and copy `apps/web/.env.example` to `apps/web/.env.local` if you want to customize the frontend API URL.

```powershell
Copy-Item .env.example .env
Copy-Item apps/web/.env.example apps/web/.env.local
```

### 2. Backend Setup (FastAPI)

Run these commands inside `backend/`:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the backend directly:
- API Docs: `http://127.0.0.1:8000/docs`
- Health endpoint: `http://127.0.0.1:8000/api/v1/health`

### 3. Frontend Setup (Next.js)

Open a **second** PowerShell terminal and run these commands inside `apps/web/`:

```powershell
cd apps/web
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. You should see the THOMU Life OS Stage 1 Foundation screen showing a live **Connected** status from the FastAPI backend.
