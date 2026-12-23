# THOMU Life OS — Complete Cross-Platform Blueprint (`v1.0+`)

**Tagline:** *One Ecosystem. One Control Center.*

This document provides the 17 engineering and design deliverables unifying Desktop, Tablet, Web, and Android Mobile experiences on top of the live THOMU Life OS modular monolith.

---

## 1. Complete Product Architecture
- **Frontend (`apps/web`)**: Next.js 15 App Router, TypeScript, Tailwind CSS dark/light token system, Recharts, Lucide icons, PWA `manifest.webmanifest`, and independent Mobile (`< 1024px`) vs Desktop (`>= 1024px`) command surfaces sharing one state & API client.
- **API & Auth Layer (`backend/app`)**: FastAPI modular monolith (`/api/v1/*`) behind same-origin Next.js rewrites (`BACKEND_INTERNAL_URL`), scrypt password hashing, HttpOnly `thomu_session` cookies, and server-side RBAC.
- **Database (`SQLAlchemy + Alembic`)**: SQLite locally on Windows -> PostgreSQL 16 on Ubuntu production (`DATABASE_URL` swap, zero code changes).
- **Local AI Gateway**: Ollama (`qwen2.5:7b`) + deterministic offline fallback + 14 scoped agents + `READ/SUGGEST/CONFIRM/PROHIBITED` permissions.
- **Automation & Vault**: n8n webhooks (`X-Webhook-Secret` + `X-Idempotency-Key`) + isolated disk vault (`backend/storage/`).

## 2. Desktop UI/UX Design (`>= 1024px`)
- Collapsible left sidebar (`AppSidebar`) with grouped modules (`OVERVIEW`, `PERSONAL`, `FINANCE`, `WORK & BUSINESS`, `KNOWLEDGE`, `INTELLIGENCE`, `SYSTEM`).
- Sticky top bar with breadcrumbs, `Ctrl+K` Global Command Palette (`GlobalSearch`), Quick Create dropdown, Notification Centre, Workspace Switcher, and User Menu.
- Customizable multi-column Command Center (`lg:block`) with interactive widget visibility/reordering and multi-card layouts.

## 3. Mobile UI/UX Design (`< 1024px`, Android-First PWA)
- Dedicated **Mobile Command Center** (`MobileCommandCenter` — never a compressed desktop copy):
  - Compact mobile greeting + Offline/Online connection badge.
  - Horizontal swipeable KPI cards (`snap-x`).
  - Segmented 1-handed bottom/tab switcher (`Focus`, `Money`, `Projects`, `AI`) so everything stays within thumb reach.
  - **Floating Quick-Action `+` Button (FAB)** + **Voice Input** capture (Web Speech API where supported) + fixed 5-slot **Mobile Bottom Bar** (`Home`, `Tasks`, `Finance`, `AI`, `Menu`).
  - Focused standalone `/login` and `/register` screens with zero sidebar clutter.

## 4. Tablet Layouts (`768px–1023px`)
- Adaptive top header + compact multi-column cards + swipeable drawer navigation (`MobileSidebar`) + touch and external keyboard (`Ctrl+K`) parity.

## 5. Design System
- **Dark Mode (Default):** Background `#0D0F12`, Secondary `#15191E`, Surface `#1B2027`, Text `#F4F7FA`, Secondary `#9AA6B2`, Border `#29313A`.
- **Optional Light Mode (`data-theme="light"`):** Background `#F5F7FA`, Secondary `#FFFFFF`, Surface `#EEF2F7`, Text `#0D1117`, Border `#D0D7DE`.
- **Customizable Accents (`data-accent`):** Cyan (`#22D3EE` / `#00D5FF`), Teal (`#14B8A6`), Gold (`#D6B56D`).
- **Typography:** Inter (`--font-inter`) with `tabular-nums` for INR currency and metrics.

## 6. Navigation Architecture
- Desktop: `AppSidebar` (260px expanded / 72px rail) + `AppHeader`.
- Mobile: `AppHeader` (compact) + `MobileBottomNav` + floating `+` FAB + `MobileSidebar` slide drawer covering all 36 routes.

## 7. Core User Flow Diagrams
- **Auth Flow:** `/register` or `/login` -> `POST /api/v1/auth/login` -> `HttpOnly thomu_session` + auto Personal & Business workspaces -> `/` Command Center.
- **Workspace Flow:** Workspace Switcher -> updates `X-Workspace-Id` -> backend verifies `Membership` -> strictly isolates Personal vs NKT Business data.
- **AI Approval Flow:** Prompt -> Intent classification -> Agent & Permission tier check (`READ`/`SUGGEST`/`CONFIRM`/`PROHIBITED`) -> `CONFIRM` queues proposal for user click -> `AuditLog` + `AiToolRun`.

## 8. Complete Screen Inventory (`41 Built Routes`)
- Core: `/`, `/my-day`, `/calendar`, `/login`, `/register`, `/workspaces`, `/settings`, `/security`, `/integrations`, `/backups`
- Personal & Planning: `/tasks`, `/goals`, `/habits`, `/journal`, `/wellness`, `/projects`
- Finance: `/finance`, `/finance/accounts`, `/finance/transactions`, `/finance/budgets`, `/finance/savings`, `/finance/wealth`
- Business OS: `/business`, `/assets`, `/operations`, `/content-studio`
- Knowledge & AI: `/second-brain`, `/notes`, `/documents`, `/learning`, `/research`, `/ai-assistant`, `/ai-agents`, `/automations`, `/analytics`, `/future-simulator`

## 9. Component Library
- Layout: `AppShell`, `AppSidebar`, `MobileSidebar`, `MobileBottomNav`, `AppHeader`, `Breadcrumbs`, `GlobalSearch`, `WorkspaceSwitcher`, `UserMenu`, `NotificationMenu`, `PageHeader`.
- Primitives: `Card`, `StatCard`, `Button`, `Badge`, `Input`, `Select`, `Textarea`, `ProgressBar`, `Modal`, `EmptyState`, `LoadingState`, `ErrorState`, `ResponsiveTable`.
- Domain: `MobileCommandCenter`, `QuickCreateModal`, `MyDayPanel`, `GoalsPanel`, `ProjectsPanel`, `CalendarPreview`, `HabitsPanel`, `FinanceOverview`, `KnowledgePanel`, `AIChatPanel`.

## 10. Database Schema (15+ Table Groups via Alembic)
- Identity & System: `users`, `sessions`, `workspaces`, `memberships`, `audit_logs`, `notifications`, `notification_preferences`
- Productivity: `projects`, `project_memberships`, `project_activity`, `goals`, `goal_milestones`, `tasks`, `task_dependencies`, `task_tags`, `habits`, `habit_logs`, `calendar_events`, `event_reminders`
- Knowledge: `notes`, `note_tags`, `journal_entries`, `documents`, `document_chunks`, `learning_courses`, `learning_lessons`, `research_projects`, `research_sources`
- Finance (`Numeric(14, 2)` INR): `financial_accounts`, `transaction_categories`, `transactions`, `budgets`, `savings_goals`, `savings_contributions`, `wealth_assets`, `wealth_liabilities`
- AI & Automation: `ai_conversations`, `ai_messages`, `ai_memory_items`, `ai_tool_runs`, `automation_workflows`, `automation_executions`, `integration_connections`
- Business & Intelligence: `business_profiles`, `departments`, `vendors`, `customers`, `business_assets`, `properties`, `leases`, `work_orders`, `review_reports`, `digital_life_twins`, `scenarios`, `creator_content`, `analytics_snapshots`

## 11. API Architecture (`/api/v1`)
REST JSON endpoints scoped by `get_workspace_context()` and `require_roles()` across `/auth`, `/workspaces`, `/notifications`, `/tasks`, `/goals`, `/habits`, `/calendar`, `/notes`, `/journal`, `/projects`, `/dashboard`, `/finance`, `/ai`, `/automations`, `/business`, `/knowledge`, and `/intelligence`.

## 12. Auth & Permission Architecture
Per-user salted `scrypt` hashes, JWT + server `UserSession` revocation, RBAC roles (`owner`, `admin`, `member`, `viewer`), rate limiting, and author-private `journal_entries`.

## 13. AI Integration Architecture
Provider-independent gateway defaulting to local Ollama (`qwen2.5:7b`), zero automatic private-journal access, explicit human approval before record mutations, and workspace-scoped RAG citations.

## 14. Docker & Ubuntu Deployment Plan
Containerized FastAPI + PostgreSQL 16 (`docker-compose.yml` + `backend/Dockerfile` + `infrastructure/deployment/ubuntu_deploy.sh`) bound strictly to `127.0.0.1` behind Tailscale Serve / Caddy HTTPS, plus `infrastructure/backups/thomu_backup.sh`.

## 15. Vercel Deployment Plan
Deploy `apps/web` via GitHub integration (`gptthomu-cmd/lifeos`, Root Directory = `apps/web`, `apps/web/vercel.json`) with `BACKEND_INTERNAL_URL` pointing to the Ubuntu reverse proxy when live.

## 16. Testing Strategy & Android Packaging Path
- Automated `pytest` integration tests covering auth, workspace isolation, exact `Decimal` finance math, AI guardrails, webhooks, Business OS, RAG, and Stage 10 intelligence.
- Frontend `next lint`, `tsc --noEmit`, `next build`, and live desktop/mobile browser verification.
- **Android Packaging (Capacitor Ready):** Once hosted on Vercel HTTPS, wrap with `npx @capacitor/cli init` pointing `server.url` to your Vercel HTTPS domain for native Android APK builds while keeping instant PWA `Add to Home Screen` active immediately.

## 17. Roadmap
All Stages 1–10 built (`v1.0`) -> Vercel frontend launch -> Ubuntu Server + PostgreSQL + Ollama activation -> Capacitor Android APK wrap.
