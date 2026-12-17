# Ubuntu Production Deployment Guide (THOMU Life OS)

## Target Hardware Baseline
Designed specifically for constrained self-hosted hardware (e.g., **Intel i5-8500T, 16GB RAM, 1TB SSD**):
- FastAPI + PostgreSQL run comfortably within <1.5GB RAM.
- Ollama uses one quantized lightweight model at a time (e.g., `qwen2.5:7b` or `qwen2.5:3b` if running concurrently with n8n).
- Remote access stays private over **Tailscale** — do **not** expose PostgreSQL port `5432` to the public internet.

## Step 1: PostgreSQL Setup on Ubuntu
```bash
sudo apt update && sudo apt install -y postgresql postgresql-contrib python3.11-venv
sudo -u postgres psql -c "CREATE USER thomu_app WITH PASSWORD 'CHANGE_THIS_STRONG_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE thomu_life_os OWNER thomu_app;"
```

## Step 2: Backend Service & Migrations
```bash
git clone https://github.com/gptthomu-cmd/lifeos.git
cd lifeos/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install "psycopg[binary]"
```

Create `/home/<user>/lifeos/.env` (never commit to Git):
```env
DATABASE_URL=postgresql+psycopg://thomu_app:CHANGE_THIS_STRONG_PASSWORD@127.0.0.1:5432/thomu_life_os
SECRET_KEY=<generate with: python3 -c "import secrets; print(secrets.token_urlsafe(48))">
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_DEFAULT_MODEL=qwen2.5:7b
CORS_ORIGINS=https://your-vercel-app.vercel.app,http://100.x.y.z:3000
```

Apply all Stage 3–10 Alembic migrations to PostgreSQL:
```bash
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Step 3: Local AI (Ollama) & n8n
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b
```
Run n8n behind Docker bound to `127.0.0.1:5678` or your Tailscale IP.

## Step 4: Frontend on Vercel (or Tailscale Next.js)
In `apps/web`, set `BACKEND_INTERNAL_URL` (or `NEXT_PUBLIC_API_BASE_URL`) to your private HTTPS backend reverse proxy (e.g., Caddy/Tailscale Funnel or VPN endpoint), and deploy `apps/web` to Vercel.
