# Generic AI Spec Generator Refactor Plan

**Goal:** Rename and restructure the current DeepSeek-specific spec generator so the website builder depends on a generic AI API generation boundary, with DeepSeek implemented as the current default provider adapter.

**Scope:**
- Rename `deepseek-spec-generator.ts` to `ai-spec-generator.ts`.
- Export generic names such as `generateAiSiteSpec` and `DEFAULT_AI_SPEC_MODEL`.
- Keep DeepSeek-specific base URL, model, env var, and request parameters inside the adapter implementation.
- Change stored generation provider from provider-specific `"deepseek"` to generic `"ai"` while keeping `model` for observability.
- Keep fallback reasons specific enough to diagnose missing DeepSeek config.
- Update imports, logs, tests, and plan checklist.

**Tasks:**
- [x] Write failing test expectation for generic fallback reason while fallback continues to work.
- [x] Rename generator file and symbols to generic AI names.
- [x] Keep DeepSeek request construction isolated in the adapter section.
- [x] Run `typecheck`, `lint`, and e2e verification.
