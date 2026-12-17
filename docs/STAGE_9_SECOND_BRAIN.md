# THOMU Life OS — Stage 9: Second Brain & Learning System (v0.9)

- **Document Management (`documents`, `document_chunks`):**
  - Validates extensions (`.txt`, `.md`, `.csv`, `.json`, `.pdf`, `.docx`), sanitizes filenames, enforces 5 MB upload cap, and stores files under private `backend/storage/<workspace_id>/` (excluded from Git and public directories).
  - Splits extracted text into overlapping chunks for workspace-isolated retrieval.
- **Cited RAG & Search (`/api/v1/knowledge/search`):**
  - Searches authorized workspace document chunks and notes, returning explicit source citations and excerpts (never invents citations or crosses workspaces).
- **Learning Hub & Research Centre:**
  - Tracks courses, lessons (with auto-calculated course completion %), research questions, findings, and cited sources.
