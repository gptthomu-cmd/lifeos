# THOMU Life OS — Complete Architecture (`v1.0`)

## Architectural Pattern: Modular Monolith
THOMU Life OS avoids premature microservices and operates as a clean modular monolith:
- **Frontend (`apps/web`)**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS dark design system, Recharts visualizations, Lucide icons, and same-origin `/api/v1/*` proxy rewrite to FastAPI so HttpOnly cookies remain strictly first-party.
- **Backend (`backend/app`)**: Python 3.11 + FastAPI + Pydantic v2 + SQLAlchemy 2.0 + Alembic migrations.
- **Database**: SQLite (`thomu_life_os.db`) for zero-friction local Windows development; switch `DATABASE_URL` to PostgreSQL 16+ on Ubuntu production without changing application code.
- **Local AI Gateway**: Provider-independent Ollama client (`qwen2.5:7b` candidate) with deterministic fallback and 14 scoped agent profiles.
- **Automation & Integrations**: n8n webhook/cron bridge with hashed per-workflow secrets (`X-Webhook-Secret`) and idempotency keys (`X-Idempotency-Key`), plus honest `not_configured` connector registry.
- **Document Vault**: Local private disk storage (`backend/storage/<workspace_id>/`) outside `public/` static directories, with SHA-256 verification and chunked retrieval.

## Database Domains (Alembic Managed)
1. **Identity & System**: `users`, `sessions`, `workspaces`, `memberships`, `audit_logs`, `notifications`, `notification_preferences`
2. **Productivity (Stage 4)**: `projects`, `project_memberships`, `project_activity`, `goals`, `goal_milestones`, `tasks`, `task_dependencies`, `task_tags`, `habits`, `habit_logs`, `calendar_events`, `event_reminders`
3. **Knowledge & Second Brain (Stages 4 & 9)**: `notes`, `note_tags`, `journal_entries`, `documents`, `document_chunks`, `learning_courses`, `learning_lessons`, `research_projects`, `research_sources`
4. **Financial Intelligence (Stage 5)**: `financial_accounts`, `transaction_categories`, `transactions`, `budgets`, `savings_goals`, `savings_contributions`, `wealth_assets`, `wealth_liabilities`
5. **AI & Automation (Stages 6 & 7)**: `ai_conversations`, `ai_messages`, `ai_memory_items`, `ai_tool_runs`, `automation_workflows`, `automation_executions`, `integration_connections`
6. **Business OS (Stage 8)**: `business_profiles`, `departments`, `vendors`, `customers`, `business_assets`, `properties`, `leases`, `work_orders`
7. **Advanced Intelligence (Stage 10)**: `review_reports`, `digital_life_twins`, `scenarios`, `creator_content`, `analytics_snapshots`

## Workspace Isolation Rule
Every workspace-owned table carries a non-null `workspace_id` foreign key and is enforced server-side via `get_workspace_context()` and `require_roles()`. Personal and Business workspaces never share ledgers, tasks, assets, or Second Brain citations.
