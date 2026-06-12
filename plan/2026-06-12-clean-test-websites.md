# Clean Test Websites Plan

**Goal:** Remove Playwright-generated website records from the local Prisma SQLite database.

**Scope:** Delete only `Site` rows owned by `yinhuadong007@gmail.com` whose titles and descriptions match the e2e test data:
- `Cedar Launch <timestamp>` with `A focused consulting website for launch operations.`
- `Spec Backed Site`, `Editor Test Site`, `Visual Edit Site`, `Code Save Site` with `A calm service website for launch planning.`

**Verification:**
- List matching sites before deletion.
- Delete matching sites through Prisma so related records cascade.
- List remaining matching sites after deletion and confirm count is `0`.
