# THOMU Life OS — Stage 8: Business Operating System (v0.8)

- **Workspace-Isolated Business Modules (`backend/app/models/business.py`, `backend/app/api/business.py`):**
  - `business_profiles`, `departments`, `vendors`, `customers`, `business_assets`, `properties`, `leases`, `work_orders`.
  - Integrates directly with Stage 5 exact-decimal `transactions` scoped to the business workspace without mixing personal finance.
  - Supports workspace team invitations (`POST /api/v1/workspaces/{id}/members`) restricted to `owner`/`admin` roles.
  - Includes GST/tax ledger summary foundation with explicit disclaimer.
