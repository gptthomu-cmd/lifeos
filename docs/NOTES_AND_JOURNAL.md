# Notes & Private Journal (`v0.4`)

- **Notes (`notes`, `note_tags`):** Markdown content, pinning (`is_pinned`), types (`note`, `idea`, `meeting`, `reference`), tags, search, and links to projects or goals.
- **Private Journal (`journal_entries`):** Enforces `JournalEntry.user_id == current_user.id` on every list, read, update, and archive query. Entries are never shared with other members or external AI services.
