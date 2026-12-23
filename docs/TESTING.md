# THOMU Life OS — Testing & Verification Guide

## 1. Backend Integration Suite (`pytest`)
Run inside `backend/`:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
Current automated test files (`12` test functions across Stages 3–10):
- `tests/test_stage3_auth_workspaces.py` — Health, registration, login, logout, session revocation, workspace isolation.
- `tests/test_stage4_productivity.py` — Projects, tasks, goals, habits, duplicate check-in prevention, calendar timezones, notes & private journal.
- `tests/test_stage5_finance.py` — Exact Decimal balances, budgets, savings goals, CSV preview/confirm, personal vs business isolation.
- `tests/test_stage6_ai.py` — AI gateway, conversations, memory toggles, tool permission tiers.
- `tests/test_stage7_automations.py` — Workflow creation, webhook secret validation, idempotency keys.
- `tests/test_stage8_business.py` — Business profile, assets, work orders, RBAC role restrictions.
- `tests/test_stage9_knowledge.py` — Safe extension blocking, file chunking, cited RAG search, learning progress.
- `tests/test_stage10_intelligence.py` — Analytics isolation, editable reviews, Digital Life Twin, Best/Base/Downside simulator math, command approval gating, Creator OS, sanitized backup export.

## 2. Frontend Checks (`apps/web/`)
```powershell
npm run lint
npm run typecheck
npm run build
```
