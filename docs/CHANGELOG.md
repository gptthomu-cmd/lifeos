# Changelog

## `v1.1.0` — Cross-Platform Dual UI, Public Site & Hybrid Cloud Readiness
- Separated public marketing site (`/`, `/features`, `/privacy`, `/terms`, `/robots.txt`, `/sitemap.xml`) from authenticated workspace routes (`/app` + signed-in `/`).
- Added dedicated Mobile Command Center (`<1024px`: swipe KPI rail, 1-handed tabs, floating `+` FAB, Voice Add, offline snapshot) and Desktop Customizable Widget bar (`>=1024px`).
- Added Gaming, PC Hardware & 3D Printing module (`/hobbies`, `/api/v1/hobbies`, Alembic `ec411516541b`).
- Added NKT Business Workspace quick presets (`/workspaces`) and `IDEA → IMPROVE` workflow strip (`/projects`).
- Added GitHub Actions CI (`.github/workflows/ci.yml`), Dependabot, PR/Issue templates, and root `SECURITY.md`.

## `v1.0.0` — Stages 1–10 Core Ecosystem
- Complete FastAPI + SQLAlchemy + Alembic backend (12 integration tests) and Next.js 15 dark UI across Productivity, Finance (INR), Local AI Gateway, n8n Automations, Business OS, Second Brain, and Stage 10 Intelligence.
