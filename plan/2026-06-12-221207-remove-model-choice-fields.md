# Plan

- Remove colorChoice, logoChoice, photoChoice, and contactChoice from the prompt payload and template input used for model generation.
- Keep the fields in the request body/UI flow so upload and step state behavior stays intact.
- Update the system prompt and TypeScript types so the model-facing contract matches the actual data used.
- Verify the affected files still compile conceptually by checking the remaining references.
