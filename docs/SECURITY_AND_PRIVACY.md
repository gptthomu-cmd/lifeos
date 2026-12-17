# THOMU Life OS — Security & Privacy Guide

## Core Security Controls
1. **Authentication & Sessions**:
   - Passwords hashed with `scrypt` per-user salt (never stored in plaintext).
   - JWT tokens bound to server-side `UserSession` records and stored in `HttpOnly`, `SameSite=Lax` cookies (`thomu_session`), enabling immediate server-side logout/revocation.
2. **Workspace Isolation & RBAC**:
   - Every workspace-scoped API endpoint calls `get_workspace_context()`, checking `Membership(workspace_id, user_id)` in the database.
   - Frontend workspace state never substitutes for backend authorization.
3. **Private Journal Protection**:
   - `journal_entries` filter strictly by `author_id == current_user.id` in addition to `workspace_id`.
   - Journal content is explicitly excluded from AI Gateway context retrieval and AI memory.
4. **Financial Integrity**:
   - Monetary values use `Numeric(14, 2)` and Python `Decimal` (`ROUND_HALF_UP`).
   - Deleted/mistaken transactions are safely reversed (`is_reversed=True`) rather than silently destroyed, maintaining an audit trail.
   - No live bank scraping credentials are stored, and AI tools marked `PROHIBITED` (`execute_payment`, `transfer_money`, `trade_investment`) cannot run.
5. **AI & Document Guardrails**:
   - `AiToolRun` logs every tool classification (`READ`, `SUGGEST`, `CONFIRM`, `RESTRICTED`, `PROHIBITED`).
   - Mutating actions (`create_task`, `create_note`, etc.) require explicit user approval (`CONFIRM`).
   - Uploaded documents validate extensions and byte sizes, store files outside public folders under `backend/storage/`, and treat extracted document text as untrusted data.
6. **Automation & Secret Hygiene**:
   - Webhook triggers require per-workflow `X-Webhook-Secret` (stored hashed) and `X-Idempotency-Key`.
   - `.env`, `.env.local`, `*.db`, `backend/storage/`, and logs are excluded in `.gitignore` and never returned in `/system-health` or `/backup-export`.
