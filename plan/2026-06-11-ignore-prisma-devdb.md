# 2026-06-11

- Ignore `prisma/dev.db` in Git so local SQLite churn does not show up as a working tree diff.
- Remove the file from the index if it is currently tracked, while keeping the local database file on disk.
- Verify the final `git status` only shows the intended ignore-rule change.
