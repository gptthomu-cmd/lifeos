# Hybrid Cloud + Ubuntu Production Deployment Guide

## Confirmed Architecture
- **Frontend:** Vercel (`apps/web`, Next.js 15 + TypeScript) using the Vercel-assigned `*.vercel.app` HTTPS URL initially (domain-independent).
- **Cloud PostgreSQL Evaluation (for Always-On Production DB):**
  - **Neon (Recommended serverless choice):** Generous free tier, branching for preview/migrations, pooled + direct connection strings, automatic backups.
  - **Supabase:** Built-in Postgres + object storage + auth options; slightly heavier if only Postgres is needed.
  - **Prisma Postgres:** Clean DX if using Prisma ORM; THOMU Life OS backend uses SQLAlchemy + Alembic, so standard PostgreSQL (`Neon` or `Supabase` or Ubuntu Postgres) fits directly via `DATABASE_URL=postgresql+psycopg://...`.
- **Ubuntu Server (`Intel i5-8500T, 16GB RAM, 1TB SSD`):** Private AI (`Ollama` + `qwen2.5:7b`), `n8n` automation, Second Brain processing, and encrypted backups behind Tailscale/WireGuard (never expose port `5432`, `11434`, or n8n admin directly to the internet).

## Deploy Sequence
1. **GitHub:** Ensure `gptthomu-cmd/lifeos` is set to **Private** in GitHub Repo Settings -> Danger Zone -> Change visibility.
2. **Vercel:** Import `gptthomu-cmd/lifeos` -> set **Root Directory** to `apps/web` -> click **Deploy**.
3. **Cloud Backend + Postgres (or Ubuntu behind Tailscale Serve HTTPS):** Set `DATABASE_URL`, `SECRET_KEY`, and `CORS_ORIGINS=https://your-app.vercel.app`, run `alembic upgrade head`, then set `BACKEND_INTERNAL_URL` in Vercel Environment Variables and redeploy.
