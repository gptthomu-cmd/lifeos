# AI Agent Permissions & Safety Model

Every AI tool call passes through `TOOL_PERMISSIONS` in [ai_gateway.py](file:///c:/Users/thomu/OneDrive/Desktop/projects/planner/backend/app/services/ai_gateway.py):

| Permission Level | Behavior | Examples |
| :--- | :--- | :--- |
| `READ` | Reads authorized workspace summaries only | `summarize_tasks`, `summarize_finance`, `search_notes` |
| `SUGGEST` | Returns proposals without mutating database | `cfo_advisory`, `suggest_milestones` |
| `CONFIRM` | Queues `pending_approval` record; executes ONLY after explicit user approval | `create_task`, `create_note` |
| `RESTRICTED` | Requires explicit authorization and extra verification | Admin workspace actions |
| `PROHIBITED` | Hard-blocked (`HTTP 403`) and logged as `blocked_prohibited` | `execute_payment`, `transfer_money`, `trade_investment`, `run_sql`, `run_shell` |
