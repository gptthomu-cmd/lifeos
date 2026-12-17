# Habit Tracking (`v0.4`)

- **Models:** `habits`, `habit_logs` (unique constraint on `(habit_id, log_date)`).
- **Integrity rules:** Duplicate check-ins on the same date return `409 Conflict` unless `allow_update=true` with `corrected_reason`, which writes an entry to `audit_logs`.
- **Metrics:** Current streak, longest streak, weekly completions, and 30-day heatmap are computed strictly from recorded check-in rows using `Asia/Kolkata` local dates.
