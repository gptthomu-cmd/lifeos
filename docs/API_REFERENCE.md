# THOMU Life OS — API Reference (v0.4)

Base prefix: `/api/v1`. Protected routes require an active session (HttpOnly cookie or `Authorization: Bearer <token>`) and workspace routes require `X-Workspace-Id: <uuid>` or `?workspace_id=<uuid>`.

- **Health:** `GET /health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Workspaces:** `GET/POST /workspaces`, `GET /workspaces/{id}/members`, `GET /workspaces/current/audit-logs`
- **Notifications:** `GET /notifications`, `POST /notifications/{id}/read`, `GET/PATCH /notifications/preferences`
- **Tasks:** `GET/POST /tasks`, `POST /tasks/bulk-update`, `GET/PATCH/DELETE /tasks/{id}`, `POST /tasks/{id}/complete`, `POST /tasks/{id}/reopen`
- **Goals:** `GET/POST /goals`, `GET/PATCH/DELETE /goals/{id}`, `GET/POST /goals/{id}/milestones`, `PATCH /goals/{id}/milestones/{milestone_id}`
- **Habits:** `GET/POST /habits`, `GET/PATCH /habits/{id}`, `POST /habits/{id}/check-ins`, `GET /habits/{id}/history`
- **Calendar:** `GET/POST /calendar/events`, `GET/PATCH/DELETE /calendar/events/{id}`
- **Notes & Journal:** `GET/POST /notes`, `GET/PATCH/DELETE /notes/{id}`, `GET/POST /journal`, `GET/PATCH/DELETE /journal/{id}`
- **Projects:** `GET/POST /projects`, `GET/PATCH/DELETE /projects/{id}`, `GET /projects/{id}/tasks`, `GET /projects/{id}/activity`
- **Dashboard:** `GET /dashboard/summary`
