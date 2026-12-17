# Project Management (`v0.4`)

- **Models:** `projects`, `project_memberships`, `project_activity`.
- **Progress formula:** `round((completed_tasks / total_eligible_tasks) * 100)` where eligible tasks are non-archived and not `cancelled`, unless `manual_progress = true`.
- **Endpoints:** `GET/POST /api/v1/projects`, `GET/PATCH/DELETE /api/v1/projects/{id}`, `GET /api/v1/projects/{id}/tasks`, `GET /api/v1/projects/{id}/activity`.
