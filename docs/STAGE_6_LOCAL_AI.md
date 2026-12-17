# THOMU Life OS — Stage 6: Local AI Gateway (v0.6)

## Architecture

- **Provider-Independent Gateway (`backend/app/services/ai_gateway.py`):**
  - Connects to local **Ollama** (`OLLAMA_BASE_URL`, default `http://127.0.0.1:11434`, `qwen2.5:7b` candidate).
  - Probes `/api/tags` with a short timeout and reports real online/offline status.
  - When Ollama is offline on a dev machine, provides a safe deterministic workspace summary fallback and still supports approval-gated task proposals.
  - Cloud providers remain disabled by default until explicitly configured.
- **14 Specialized Agent Profiles:**
  - Defined declaratively in `AGENT_CATALOG` (`life`, `daily_planning`, `task`, `goal`, `finance`, `ai_cfo`, `project`, `business`, `knowledge`, `learning`, `research`, `creator`, `automation`, `analytics`).
- **Inspectable Memory (`ai_memory_items`):**
  - Users can view, add, enable/disable, and delete memory items per workspace.
  - Private `journal_entries` are never included in AI context retrieval.
