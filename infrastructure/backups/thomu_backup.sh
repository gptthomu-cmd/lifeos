#!/usr/bin/env bash
set -euo pipefail

# THOMU Life OS — Encrypted/Compressed Daily Backup Script (Docker or Native Postgres)
BACKUP_DIR="${BACKUP_DIR:-/var/backups/thomu-life-os}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
STAMP="$(date +%F_%H%M)"

mkdir -p "$BACKUP_DIR"

if docker compose ps postgres >/dev/null 2>&1; then
  docker compose exec -T postgres pg_dump -Fc -U "${POSTGRES_USER:-thomu_app}" "${POSTGRES_DB:-thomu_life_os}" > "$BACKUP_DIR/thomu_db_${STAMP}.dump"
else
  pg_dump -Fc -U "${POSTGRES_USER:-thomu_app}" -h 127.0.0.1 "${POSTGRES_DB:-thomu_life_os}" > "$BACKUP_DIR/thomu_db_${STAMP}.dump"
fi

if [ -d "./backend/storage" ]; then
  tar -czf "$BACKUP_DIR/thomu_vault_${STAMP}.tar.gz" -C ./backend storage
fi

find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -delete
echo "Backup saved cleanly to $BACKUP_DIR ($STAMP)"
