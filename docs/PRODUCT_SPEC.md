# THOMU Life OS — Product Specification (`v1.0+`)

**Product Name:** THOMU Life OS  
**Tagline:** *One Ecosystem. One Control Center.*  
**Architecture:** Modular monolith (`apps/web` Next.js 15 + `backend` FastAPI + SQLAlchemy/Alembic + Ollama local AI).

## Core Modules Implemented
1. **Command Center (`/`, `/my-day`, `/calendar`):** Separate Desktop (`>=1024px` customizable widget grid + expandable sidebar + `Ctrl+K` command palette) and Mobile (`<1024px` swipeable KPI rail, 1-handed segmented tabs, Voice Add, floating `+` FAB, offline cached read snapshot, bottom nav).
2. **Life Planner (`/tasks`, `/goals`, `/habits`, `/projects`, `/journal`, `/notes`):** Full CRUD, dependencies, streaks, UTC/Asia-Kolkata calendar, author-private journal, and `IDEA → SCOPE → BUILD → TEST → VALIDATE → SHIP → IMPROVE` workflow bar.
3. **AI CFO & Personal Finance (`/finance/*`):** Exact `Numeric(14, 2)` INR (`₹`) accounts, ledger transactions, CSV preview/import, safe reversals, budgets, savings goals, manual wealth tracking, strict Personal vs Business separation.
4. **Business OS & NKT Workspaces (`/business`, `/workspaces`, `/assets`, `/operations`):** 1-click workspace presets for `NKT Group`, `NKT Vessels House`, `Nedumpurath Towers`, `NKT Charge Hub`, plus vendors, customers, assets, properties, leases, work orders, and RBAC roles.
5. **AI Command Center (`/ai-assistant`, `/ai-agents`, `/analytics`):** Local-first Ollama (`qwen2.5:7b`) + deterministic offline fallback, 14 scoped agent profiles, inspectable memory, cited Command Center Q&A, and `READ`/`SUGGEST`/`CONFIRM`/`PROHIBITED` enforcement.
6. **Second Brain & Learning (`/second-brain`, `/documents`, `/learning`, `/research`):** Private file vault (`backend/storage/`), text extraction/chunking, workspace-isolated cited search, courses/lessons, research sources.
7. **Creator Studio (`/content-studio`):** Ideas, scripts, drafts, schedules (never auto-publishes).
8. **Future Simulator & Reviews (`/future-simulator`, `/analytics`):** Deterministic Best/Base/Downside INR projections and editable Weekly/Monthly review drafts.
9. **Automation, Security & Backups (`/automations`, `/integrations`, `/security`, `/backups`, `/settings`):** n8n webhook secrets + idempotency, Dark/Light/Accent theme customizer, sanitized JSON backup export.

## Planned Future Expansions (Not Yet Built)
- **Gaming & Hobbies Hub:** Game library, PC hardware inventory, and 3D printing tracker.
- **Native Android APK (Capacitor):** Planned after live Vercel HTTPS + Ubuntu PostgreSQL deployment (PWA standalone mode is already active).
