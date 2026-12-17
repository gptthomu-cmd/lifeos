# Backup & Recovery Guide

## 1. Automated PostgreSQL Backup (Ubuntu Server)
Create `/usr/local/bin/thomu_backup.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="/var/backups/thomu-life-os"
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%F_%H%M)

pg_dump -Fc -U thomu_app -h 127.0.0.1 thomu_life_os > "$BACKUP_DIR/db_$STAMP.dump"
tar -czf "$BACKUP_DIR/vault_$STAMP.tar.gz" -C /home/$USER/lifeos/backend storage

# Optional symmetric encryption before off-machine sync:
# gpg --batch --yes --passphrase-file /root/.thomu_backup_key -c "$BACKUP_DIR/db_$STAMP.dump"

find "$BACKUP_DIR" -type f -mtime +30 -delete
```
Schedule daily via `crontab -e`:
```cron
0 2 * * * /usr/local/bin/thomu_backup.sh >> /var/log/thomu_backup.log 2>&1
```

## 2. Local Windows SQLite Backup
Simply stop the backend briefly or copy safely while idle:
- Database file: `backend/thomu_life_os.db`
- Document vault: `backend/storage/`
- Alternatively, open **System -> Backup & Restore (`/backups`)** and click **Export Sanitized JSON Snapshot** (`GET /api/v1/intelligence/backup-export`).

## 3. Restore Verification Drill
Never trust an untested backup. Periodically test on a staging database:
```bash
createdb -U thomu_app thomu_restore_test
pg_restore -U thomu_app -d thomu_restore_test /var/backups/thomu-life-os/db_LATEST.dump
psql -U thomu_app -d thomu_restore_test -c "SELECT count(*) FROM tasks; SELECT count(*) FROM transactions;"
```
