# Unsplash AI Image Planning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate site templates and previews with AI-selected Unsplash images based on user input, then render those URLs into background, hero, preview, and gallery slots.

**Architecture:** Add a small image-planning layer that turns the AI/site input into normalized image intents, resolve those intents to stable `images.unsplash.com` URLs from a local curated map, and thread the resolved assets through the spec and static renderer. Keep the public app shell unchanged and preserve fallback behavior when AI does not provide image guidance.

**Tech Stack:** Next.js 16, TypeScript, local JSON/spec generation, static HTML renderer, Playwright, ESLint, Unsplash hotlinked image URLs.

---

### Task 1: Add a reusable Unsplash image planner

**Files:**
- Create: `src/lib/website-builder/unsplash-images.ts`
- Test: `tests/unsplash-images.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { resolveUnsplashImagePlan } from "@/lib/website-builder/unsplash-images";

describe("resolveUnsplashImagePlan", () => {
  it("maps an AI/tool website input to workspace and dashboard images", () => {
    const plan = resolveUnsplashImagePlan({
      title: "Atlas AI",
      description: "An AI workspace for product teams",
      websiteType: "Landing page",
      styleChoice: "Strong & Bold",
      customColors: "",
      logoAssetUrl: "",
      photoAssetUrls: [],
      contactInfo: { phone: "", email: "", address: "" },
    });

    expect(plan.heroImage?.url).toContain("images.unsplash.com/photo-");
    expect(plan.galleryImages.length).toBeGreaterThan(0);
    expect(plan.backgroundImage?.url).toContain("images.unsplash.com/photo-");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/unsplash-images.test.ts -w 1`
Expected: FAIL because the module does not exist yet.

- [ ] **Step 3: Write minimal implementation**

```ts
export function resolveUnsplashImagePlan(input) {
  return {
    backgroundImage: { url: "https://images.unsplash.com/photo-1461988320302-91bde64fc8e4?..." },
    heroImage: { url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?..." },
    galleryImages: [{ url: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?..." }],
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/unsplash-images.test.ts -w 1`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/website-builder/unsplash-images.ts tests/unsplash-images.test.ts
git commit -m "feat: add unsplash image planner"
```

### Task 2: Thread image planning into site generation

**Files:**
- Modify: `src/lib/website-builder/json-render-site.ts`
- Modify: `src/lib/website-builder/prompts.ts`
- Modify: `src/lib/website-builder/prompt_system.md`
- Test: `tests/render-spec-static.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { buildSiteJourneySpec } from "@/lib/website-builder/json-render-site";

it("adds Unsplash image assets and image-backed hero/media sections", () => {
  const specFile = buildSiteJourneySpec({
    title: "Studio Nova",
    description: "A creative agency site with a premium visual presence",
    websiteType: "Multi-Page",
    styleChoice: "Elegant & Refined",
    customColors: "",
    logoAssetUrl: "",
    photoAssetUrls: [],
    contactInfo: { phone: "", email: "", address: "" },
  });

  expect(specFile.spec.assets?.photos?.length).toBeGreaterThan(0);
  expect(JSON.stringify(specFile.spec)).toContain("images.unsplash.com");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/render-spec-static.test.ts -w 1`
Expected: FAIL because the spec has no Unsplash planning yet.

- [ ] **Step 3: Write minimal implementation**

```ts
const imagePlan = resolveUnsplashImagePlan(input);
spec.assets = { ...(spec.assets ?? {}), photos: imagePlan.photos };
hero.props.visual = imagePlan.heroVisual;
pageStack.props.backgroundImage = imagePlan.backgroundImage;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/render-spec-static.test.ts -w 1`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/website-builder/json-render-site.ts src/lib/website-builder/prompts.ts src/lib/website-builder/prompt_system.md tests/render-spec-static.test.ts
git commit -m "feat: generate unsplash image assets"
```

### Task 3: Render Unsplash images in the static preview and generated pages

**Files:**
- Modify: `src/lib/website-builder/render-spec-static.ts`
- Modify: `src/app/globals.css`
- Test: `tests/sitejourney.spec.ts`

- [ ] **Step 1: Write the failing test**

```ts
expect(page.locator("img[src*='images.unsplash.com']")).toHaveCountGreaterThan(0);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:e2e -- tests/sitejourney.spec.ts -g "generated site images"`
Expected: FAIL because the renderer does not yet emit the new image-backed sections.

- [ ] **Step 3: Write minimal implementation**

```ts
// Add background-image support to SiteShell
// Render hero visual images when src is present
// Keep gallery/product preview responsive with lazy loading
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:e2e -- tests/sitejourney.spec.ts -g "generated site images"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/website-builder/render-spec-static.ts src/app/globals.css tests/sitejourney.spec.ts
git commit -m "feat: render unsplash images in previews"
```

### Task 4: Validate the full flow

**Files:**
- Modify as needed from Tasks 1-3
- Test: `tests/render-spec-static.test.ts`
- Test: `tests/sitejourney.spec.ts`

- [ ] **Step 1: Run typecheck**

Run: `npm run typecheck`
Expected: PASS.

- [ ] **Step 2: Run lint**

Run: `npm run lint`
Expected: PASS.

- [ ] **Step 3: Run targeted e2e**

Run: `npm run test:e2e -- tests/sitejourney.spec.ts`
Expected: PASS with generated pages showing Unsplash-backed visuals.

- [ ] **Step 4: Commit final cleanup**

```bash
git add -A
git commit -m "feat: add ai-driven unsplash imagery"
```
