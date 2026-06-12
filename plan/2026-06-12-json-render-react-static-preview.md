# Json Render Static Preview Plan

**Goal:** Replace the fixed hand-written preview HTML path with a real spec-driven static rendering path so `NextAppSpec` component trees control the generated website output.

**Root Cause:** `renderSpecToFiles()` currently ignores most of the spec and builds `index.html` through fixed helpers (`renderNav`, `renderPage`, `createStyles`). The preview iframe reads `index.html`, so changing `spec` does not change visual structure unless those fixed helpers consume the changed fields.

**Architecture:**
- Add a server-side static renderer for `NextAppSpec`.
- Merge route layout and page specs by replacing the layout `Slot` element with the route page root.
- Render the merged flat spec using a website-builder component registry that emits static HTML strings.
- Avoid importing `@json-render/react` or `react-dom/server` from App Route dependencies because this Next/Turbopack runtime treats them as incompatible route-handler dependencies.
- Keep static files (`index.html`, `styles.css`, `script.js`, `sitejourney.spec.json`) so the existing editor/iframe/database flow remains intact.
- Support current core components plus richer landing-page components (`PageStack`, `BentoGrid`, `Steps`, `CTA`, `ContactForm`, `FAQ`, etc.).

**Tasks:**
- [x] Add a failing e2e assertion proving a spec headline appears in preview HTML.
- [x] Create the static renderer and registry.
- [x] Wire `renderSpecToFiles()` to render through the new renderer.
- [x] Update AI validation allowed component types to match renderer support.
- [x] Run typecheck, lint, and e2e.
