# NVIDIA Spec Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Use NVIDIA's OpenAI-compatible API to generate a `sitejourney.spec.json` from the user's website creation inputs and the local website-builder constraints, then make that spec visible in the frontend editor.

**Architecture:** Keep NVIDIA access server-side only. Add a focused generator module that builds the prompt, streams model output, extracts and validates a `NextAppSpec`, and falls back to the deterministic builder when the key or model output is unavailable. `/api/sites` remains the creation boundary and stores generated files, while the editor code panel exposes the spec file for inspection.

**Tech Stack:** Next.js App Router Route Handlers, TypeScript, OpenAI SDK with NVIDIA `baseURL`, `@json-render/next` spec types, Playwright e2e tests.

---

### Task 1: Lock The Frontend Spec Visibility Contract

**Files:**
- Modify: `tests/sitejourney.spec.ts`
- Modify: `src/components/editor-client.tsx`

- [x] **Step 1: Write the failing test**

Add assertions to the existing code editor test so it opens the Code modal and expects `sitejourney.spec.json` to be visible alongside `index.html`.

- [x] **Step 2: Run test to verify it fails**

Run: `rtk npm run test:e2e -- --grep "code editor save survives reload"`
Expected: FAIL because `sitejourney.spec.json` is currently hidden by `hiddenSourceFiles`.

- [x] **Step 3: Write minimal implementation**

Remove `sitejourney.spec.json` from `hiddenSourceFiles` so the generated spec is available to the frontend.

- [x] **Step 4: Run test to verify it passes**

Run: `rtk npm run test:e2e -- --grep "code editor save survives reload"`
Expected: PASS.

### Task 2: Add NVIDIA Spec Generator

**Files:**
- Create: `src/lib/website-builder/nvidia-spec-generator.ts`
- Modify: `src/lib/website-builder/json-render-site.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

- [x] **Step 1: Write the fallback contract test**

Extend the spec storage test to assert that generated `sitejourney.spec.json` includes `generation.provider: "fallback"` and `generation.reason: "missing-nvidia-api-key"` when no `NVIDIA_API_KEY` is configured. This keeps e2e deterministic and avoids real network or secret-dependent tests.

- [x] **Step 2: Run test to verify it fails**

Run: `rtk npm run test:e2e -- --grep "site creation stores a json-render Next spec"`
Expected: FAIL until generator metadata and fallback reason exist.

- [x] **Step 3: Install dependency**

Run: `rtk npm install openai`

- [x] **Step 4: Implement generator**

Create a lazy OpenAI client using `process.env.NVIDIA_API_KEY` and `baseURL: "https://integrate.api.nvidia.com/v1"`. Generate with model `deepseek-ai/deepseek-v4-pro`, `temperature: 1`, `top_p: 0.95`, `max_tokens: 16384`, `chat_template_kwargs: { thinking: true }`, and `stream: true`. Accumulate streamed chunks, extract JSON, validate the spec shape against local constraints, and return `null` on any recoverable failure.

- [x] **Step 5: Wire async site template generation**

Add `buildJsonRenderSiteTemplateWithAi(input)` that first builds the deterministic fallback, tries NVIDIA, logs request/result/fallback milestones, stores generation metadata in the spec file, and renders files from the selected spec.

- [x] **Step 6: Run test to verify it passes**

Run: `rtk npm run test:e2e -- --grep "site creation stores a json-render Next spec"`
Expected: PASS.

### Task 3: Route Wiring And Verification

**Files:**
- Modify: `src/app/api/sites/route.ts`
- Modify: `src/lib/site-template.ts`
- Modify: `tests/sitejourney.spec.ts`

- [x] **Step 1: Update route to await async builder**

Call `await buildFirstSiteTemplate(templateInput)` in `/api/sites` and keep all database writes unchanged.

- [x] **Step 2: Add logging**

Log key events with `[sitejourney:nvidia-spec]` and `[sitejourney:sites]`, including sanitized input dimensions, whether NVIDIA is configured, streamed character count, validation result, selected provider, and site id. Never log `NVIDIA_API_KEY` or full user content.

- [x] **Step 3: Run full verification**

Run:
`rtk npm run typecheck`
`rtk npm run lint`
`rtk npm run test:e2e`

Expected: all commands exit 0.
