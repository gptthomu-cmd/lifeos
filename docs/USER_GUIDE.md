# THOMU Life OS — Beginner User Guide

Tagline: **YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.**

## Starting the App Locally (Windows)
Open two PowerShell terminals inside `c:\Users\thomu\OneDrive\Desktop\projects\planner`:

**Terminal 1 (Backend API):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 (Frontend Web App):**
```powershell
cd apps\web
npm run dev
```

Open your browser at `http://localhost:3000`, register an account, and switch freely between your **Personal** and **Business** workspaces in the top header.

## Module Tour
- **Overview (`/` Dashboard, `/my-day`, `/calendar`)**: Greeting by local time, daily priorities, deadlines, events, habit check-ins, finance snapshot, and Quick Create (`Ctrl+K` / `+ Quick Create`).
- **Productivity (`/tasks`, `/goals`, `/habits`, `/projects`, `/journal`, `/notes`)**: Link tasks to projects and goals, track exact habit streaks without fake check-ins, and keep daily journals strictly private to your author account.
- **Financial Intelligence (`/finance`, `/finance/accounts`, `/finance/transactions`, `/finance/budgets`, `/finance/savings`, `/finance/wealth`)**: Exact INR (`₹`) decimal ledger, CSV preview before import, reversal-safe corrections, and advisory AI CFO insights. Personal and Business finances never mix.
- **Local AI (`/ai-assistant`, `/ai-agents`)**: Connects to Ollama (`qwen2.5:7b`) when installed locally, falls back safely when offline, enforces `READ`/`SUGGEST`/`CONFIRM`/`PROHIBITED` tiers, and lets you inspect/delete AI memory.
- **Automations & Business OS (`/automations`, `/integrations`, `/business`, `/assets`, `/operations`)**: Manage n8n webhook triggers, business assets, properties/leases, work orders, and team roles.
- **Second Brain (`/second-brain`, `/documents`, `/learning`, `/research`)**: Upload Markdown/TXT/CSV/PDF/DOCX files privately, search with cited excerpts, and track courses and research findings.
- **Stage 10 Intelligence (`/analytics`, `/future-simulator`, `/content-studio`, `/backups`)**: Run Best/Base/Downside financial scenarios, edit weekly/monthly review drafts, tune your Digital Life Twin, use Creator OS drafts, and export JSON snapshots.
