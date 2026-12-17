# THOMU Life OS — Stage 7: Automation Engine & Integrations (v0.7)

- **Workflows & Executions (`automation_workflows`, `automation_executions`):**
  - Supports `manual`, `schedule`, and `webhook` triggers across `personal`, `business`, `knowledge`, and `ai` templates.
  - Webhook triggers generate a one-time secret stored solely as a SHA-256 hash (`webhook_secret_hash`), validated with constant-time `hmac.compare_digest` via `X-Webhook-Secret`.
  - Duplicate webhook deliveries are blocked via `UniqueConstraint(workflow_id, idempotency_key)`.
- **Optional Connector Registry (`integration_connections`):**
  - Tracks `google_calendar`, `google_drive`, `gmail`, `github`, `notion`, `telegram`, `discord`, and `n8n` honestly as `not_configured` until explicitly configured.
