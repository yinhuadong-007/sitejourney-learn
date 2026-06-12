# DeepSeek Spec Provider Replacement Plan

**Goal:** Replace the current NVIDIA OpenAI-compatible spec generator with DeepSeek's official OpenAI-compatible API.

**Scope:**
- Use `DEEPSEEK_API_KEY`, not `NVIDIA_API_KEY`.
- Use `baseURL: "https://api.deepseek.com"` and model `deepseek-v4-pro`.
- Use non-streaming chat completions with `thinking: { type: "enabled" }` and `reasoning_effort: "high"`.
- Keep spec validation, fallback creation, frontend `sitejourney.spec.json` visibility, and sanitized logs.
- Update docs and tests to reflect DeepSeek naming.

**Tasks:**
- [x] Change e2e fallback assertions from NVIDIA to DeepSeek and verify the test fails before implementation.
- [x] Replace the generator module and exports with DeepSeek naming and request parameters.
- [x] Update builder metadata, route logs, README environment docs, and plan wording.
- [x] Run `typecheck`, `lint`, and e2e verification.
