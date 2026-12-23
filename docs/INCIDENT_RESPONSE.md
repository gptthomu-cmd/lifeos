# Incident Response Runbook

1. **Suspected Credential / `.env` Exposure:** Stop deployments immediately -> rotate `SECRET_KEY`, `DATABASE_URL` password, and any API keys -> clean Git history if committed -> verify new credentials.
2. **Unauthorized Access Alert:** Inspect `audit_logs` and revoke active `sessions` (`POST /api/v1/auth/logout` or DB `revoked_at` update).
3. **Database / Migration Failure:** Halt writes -> restore latest verified `pg_dump` snapshot (`docs/BACKUP_AND_RECOVERY.md`) -> verify row counts before reopening traffic.
