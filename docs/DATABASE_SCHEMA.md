# THOMU Life OS — Database Schema Overview

All tables are defined with SQLAlchemy 2.0 ORM (`backend/app/models/`) and versioned by Alembic (`backend/migrations/versions/`).

- **Identity & System (`identity.py`, `system.py`):** `users`, `sessions`, `workspaces`, `memberships`, `audit_logs`, `notifications`, `notification_preferences`
- **Productivity (`productivity.py`):** `projects`, `project_memberships`, `project_activity`, `goals`, `goal_milestones`, `tasks`, `task_dependencies`, `task_tags`, `habits`, `habit_logs`, `calendar_events`, `event_reminders`
- **Knowledge & Second Brain (`knowledge.py`, `second_brain.py`):** `notes`, `note_tags`, `journal_entries`, `documents`, `document_chunks`, `learning_courses`, `learning_lessons`, `research_projects`, `research_sources`
- **Finance (`finance.py`):** `financial_accounts`, `transaction_categories`, `transactions`, `budgets`, `savings_goals`, `savings_contributions`, `wealth_assets`, `wealth_liabilities` (exact `Numeric(14, 2)`)
- **AI & Automation (`ai.py`, `automation.py`):** `ai_conversations`, `ai_messages`, `ai_memory_items`, `ai_tool_runs`, `automation_workflows`, `automation_executions`, `integration_connections`
- **Business OS (`business.py`):** `business_profiles`, `departments`, `vendors`, `customers`, `business_assets`, `properties`, `leases`, `work_orders`
- **Intelligence (`intelligence.py`):** `review_reports`, `digital_life_twins`, `scenarios`, `creator_content`, `analytics_snapshots`

Every workspace-owned table includes a `workspace_id` foreign key (`ON DELETE CASCADE`) enforced by backend authorization.
