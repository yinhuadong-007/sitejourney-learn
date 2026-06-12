# Json Render Next UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the current hard-coded HTML template generation path with a json-render Next app spec path while keeping the existing editor preview and code editor working.

**Architecture:** Upgrade the app to Next 16.2 so `@json-render/next` is a supported dependency. Generate a SiteJourney `NextAppSpec` from the creation flow, convert that spec to portable preview files for the existing iframe editor, and persist the source spec as JSON alongside `index.html`, `styles.css`, and `script.js`.

**Tech Stack:** Next.js 16.2, React 19.2, `@json-render/core`, `@json-render/react`, `@json-render/next`, TypeScript, Prisma SQLite, Playwright.

---

### Task 1: Dependency Upgrade

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Verify: `node_modules`

- [x] **Step 1: Install supported runtime packages**

Run: `rtk npm install next@16.2.9 react@latest react-dom@latest @json-render/core@0.19.0 @json-render/react@0.19.0 @json-render/next@0.19.0 zod@^4.3.6`

Expected: `package.json` contains Next 16.2.9 and json-render packages; npm resolves without peer dependency errors.

- [x] **Step 2: Run type preparation**

Run: `rtk npx prisma generate`

Expected: Prisma client is generated successfully.

### Task 2: Json Render Website Builder

**Files:**
- Create: `src/lib/website-builder/json-render-site.ts`
- Modify: `src/lib/site-template.ts`

- [x] **Step 1: Create a spec-first builder**

Add a focused module that exports:
- `SITE_SPEC_FILE = "sitejourney.spec.json"`
- `type SiteJourneySpecFile`
- `buildSiteJourneySpec(input)`
- `renderSpecToFiles(specFile)`
- `buildJsonRenderSiteTemplate(input)`
- `readSiteJourneySpecFile(files)`

The generated spec must use `NextAppSpec` with metadata, a reusable layout, `/`, `/services`, `/process`, and `/contact` routes. The preview export must include accessible HTML headings and nav links that existing editor tests can inspect inside the iframe.

- [x] **Step 2: Keep the legacy import stable**

Update `src/lib/site-template.ts` so `buildFirstSiteTemplate(input)` delegates to `buildJsonRenderSiteTemplate(input)`. This preserves current API routes while replacing their implementation.

### Task 3: Persist And Edit Spec-Aware Sites

**Files:**
- Modify: `src/app/api/sites/route.ts`
- Modify: `src/app/api/editor/message/route.ts`
- Modify: `src/components/editor-client.tsx`

- [x] **Step 1: Persist the source spec on creation**

Ensure `/api/sites` stores `sitejourney.spec.json` as one of the `SiteFile` records and includes it in history snapshots.

- [x] **Step 2: Make simulated AI edits update the spec and preview HTML**

When `/api/editor/message` receives a message, parse `sitejourney.spec.json` if present, update homepage copy metadata in the spec, regenerate preview files, persist all changed files, and add a history snapshot containing every generated file. If the spec file is missing, retain the current HTML-comment fallback.

- [x] **Step 3: Hide generated spec from the code editor by default**

Keep `sitejourney.spec.json` available in site files for storage/debugging, but the code modal should default to human-editable preview files and not break Monaco language selection.

### Task 4: Tests And Verification

**Files:**
- Modify: `tests/sitejourney.spec.ts`

- [x] **Step 1: Add API coverage for spec-backed creation**

Extend the creation helper or add a focused test assertion that `/api/sites` creates a site whose files include `sitejourney.spec.json`, valid JSON, and rendered HTML containing nav links for Services, Process, and Contact.

- [x] **Step 2: Run static validation**

Run: `rtk npm run lint`

Expected: no ESLint errors.

Run: `rtk npm run typecheck`

Expected: TypeScript passes.

- [x] **Step 3: Run build validation**

Run: `rtk proxy powershell -NoProfile -Command "`$env:DATABASE_URL='file:./dev.db'; npm run build"`

Expected: Next 16 build completes successfully.

- [x] **Step 4: Run e2e validation**

Run: `rtk proxy powershell -NoProfile -Command "`$env:DATABASE_URL='file:./dev.db'; npm run test:e2e"`

Expected: Playwright test suite passes.

- [x] **Step 5: Clean validation side effects**

Run: `rtk git status --short`

Expected: only intended source, lockfile, package, and plan changes remain; local database/test-result side effects are restored if produced.
