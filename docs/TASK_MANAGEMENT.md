# Task Management (`v0.4`)

- **Model:** `tasks`, `task_dependencies`, `task_tags` in [productivity.py](file:///c:/Users/thomu/OneDrive/Desktop/projects/planner/backend/app/models/productivity.py).
- **Statuses:** `inbox`, `not_started`, `in_progress`, `waiting`, `completed`, `cancelled`.
- **Priorities:** `low`, `medium`, `high`, `urgent`.
- **Endpoints:** `GET/POST /api/v1/tasks`, `GET/PATCH/DELETE /api/v1/tasks/{id}`, `POST /api/v1/tasks/{id}/complete`, `POST /api/v1/tasks/{id}/reopen`, `POST /api/v1/tasks/bulk-update`.
- **Cross-module links:** Completing/reopening a task linked to a project automatically recalculates project progress unless `manual_progress` is enabled.
