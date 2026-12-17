# Calendar & Scheduling (`v0.4`)

- **Models:** `calendar_events`, `event_reminders`.
- **Timezone:** All timestamps are normalized and stored in UTC (`DateTime(timezone=True)`), with `Asia/Kolkata` as the default display timezone.
- **Conflicts:** Overlapping non-all-day events in the same workspace return a `conflicts` warning list without silent data loss.
