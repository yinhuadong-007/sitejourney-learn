# AI Spec Streaming Logs Plan

**Goal:** Change the generic AI spec generator to use streaming chat completions and print useful generation progress logs.

**Scope:**
- Keep `ai-spec-generator.ts` as the generic boundary.
- Keep the current default provider and model configuration as-is.
- Change the provider request from non-streaming to streaming.
- Accumulate streamed text chunks into the same JSON extraction and validation path.
- Print process logs for request creation, stream opening, chunk progress, completion, validation, and errors.
- Avoid logging API keys or full user input.

**Tasks:**
- [x] Run a focused failing check that shows the current generator still uses `stream: false`.
- [x] Update the OpenAI SDK type and request builder to streaming mode.
- [x] Add chunk-level progress logging and final stream summary.
- [x] Run `typecheck`, `lint`, and focused e2e verification.
