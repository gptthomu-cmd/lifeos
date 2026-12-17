# Goal Management (`v0.4`)

- **Models:** `goals`, `goal_milestones`.
- **Categories:** `personal`, `financial`, `business`, `career`, `learning`, `health_fitness`, `technology`, `creative`.
- **Behavior:** Numeric goals calculate `progress` from `current_value / target_value` without automatically marking `status = "completed"`.
- **Endpoints:** `GET/POST /api/v1/goals`, `GET/PATCH/DELETE /api/v1/goals/{id}`, `GET/POST /api/v1/goals/{id}/milestones`, `PATCH /api/v1/goals/{id}/milestones/{milestone_id}`.
