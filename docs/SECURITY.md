# THOMU Life OS — Security Architecture

See [SECURITY_AND_PRIVACY.md](SECURITY_AND_PRIVACY.md) for the complete control summary.

Key non-negotiables enforced in code:
- Per-user salted `scrypt` password hashing (`backend/app/core/security.py`).
- Same-origin `HttpOnly` cookie session bound to `UserSession` database revocation.
- Every workspace API calls `get_workspace_context()` and role checks via `require_roles()`.
- Private `journal_entries` filter on `author_id == current_user.id` and are excluded from AI context.
- Exact `Decimal` monetary math with non-destructive transaction reversals (`is_reversed`).
- AI `PROHIBITED` tool blocks (`execute_payment`, `transfer_money`, `trade_investment`, `run_sql`, `run_shell`) + `CONFIRM` approval gating.
- `.gitignore` excludes `.env`, `.env.local`, `*.db`, `backend/storage/`, `.venv/`, and `node_modules/`.
