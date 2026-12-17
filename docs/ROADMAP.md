# THOMU Life OS — Build Roadmap

- **Stage 1 — Foundation (Completed):** Environment inspection, Git repository, minimal FastAPI backend (`/api/v1/health`), minimal Next.js frontend, end-to-end connectivity check.
- **Stage 2 — Design System & Application Shell (Completed):** Dark theme tokens, responsive collapsible sidebar + mobile drawer, header, global search, workspace switcher, 34 navigation routes, interactive Command Centre prototype dashboard, and updated documentation.
- **Stage 3 — Database, Auth & Workspace Isolation (Next):** PostgreSQL setup, Alembic migrations, identity tables (`users`, `sessions`, `workspaces`, `memberships`), password hashing, session protection, and backend `workspace_id` authorization.
- **Stage 4 — Core Productivity & Knowledge Modules:** Persistent Tasks, Goals, Milestones, Habits, Calendar Events, Notes, Tags, and Projects.
- **Stage 5 — Personal Finance Foundation:** Financial accounts, exact-decimal INR (`₹`) transactions, categories, budgets, savings goals, and strict personal/business ledger isolation.
- **Stage 6 — Local AI Gateway:** Ollama + Qwen integration, provider-independent gateway, conversation logs, and approval-gated AI actions.
- **Stage 7 — Testing, Security & Backups:** Automated test suites, security hardening, backup/restore verification.
- **Stage 8 — Production Deployment:** Vercel frontend, Ubuntu self-hosted backend + PostgreSQL + Ollama + n8n, private Tailscale connectivity.
