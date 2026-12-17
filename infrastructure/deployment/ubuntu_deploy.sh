#!/usr/bin/env bash
set -euo pipefail

# THOMU Life OS — Ubuntu Server Production Bootstrap (runs backend + PostgreSQL on 127.0.0.1)
# Intended for Ubuntu 22.04/24.04 behind Tailscale or Caddy/Nginx reverse proxy.

echo "[1/4] Checking Docker & Compose..."
command -v docker >/dev/null 2>&1 || { echo "Install Docker first: https://docs.docker.com/engine/install/ubuntu/"; exit 1; }

if [ ! -f ".env" ]; then
  echo "Generating starter .env from .env.example (edit passwords/CORS_ORIGINS before production exposure)..."
  SECRET_GEN=$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')
  PG_PASS=$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')
  cat > .env <<EOF
POSTGRES_USER=thomu_app
POSTGRES_PASSWORD=${PG_PASS}
POSTGRES_DB=thomu_life_os
SECRET_KEY=${SECRET_GEN}
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_DEFAULT_MODEL=qwen2.5:7b
CORS_ORIGINS=http://localhost:3000
EOF
  chmod 600 .env
fi

echo "[2/4] Building & starting PostgreSQL + FastAPI containers..."
docker compose up -d --build

echo "[3/4] Waiting for API health..."
sleep 5
curl -fsS http://127.0.0.1:8000/api/v1/health && echo ""

echo "[4/4] Deployment complete!"
echo "- Backend API: http://127.0.0.1:8000 (bind Caddy/Tailscale Serve to forward HTTPS to 127.0.0.1:8000)"
echo "- PostgreSQL is bound strictly to 127.0.0.1:5432 (not exposed publicly)."
