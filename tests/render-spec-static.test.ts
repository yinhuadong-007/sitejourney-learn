import assert from "node:assert/strict";
import { createJsonRenderStaticStyles, renderNextAppSpecToStaticMarkup } from "../src/lib/website-builder/render-spec-static";
import { buildSiteJourneySpec, renderSpecToFiles } from "../src/lib/website-builder/json-render-site";

void (async () => {
  const spec = {
    layouts: {
      main: {
        root: "site-shell",
        elements: {
          "site-shell": {
            type: "SiteShell",
            props: { title: "Renderer Coverage", theme: "dark", accent: "blue" },
            children: ["slot"],
          },
          slot: { type: "Slot", props: {}, children: [] },
        },
      },
    },
    routes: {
      "/": {
        layout: "main",
        metadata: { title: "Renderer Coverage", description: "Prompt component renderer coverage" },
        page: {
          root: "landing-page",
          state: {},
          elements: {
            "landing-page": {
              type: "PageStack",
              props: {},
              children: ["features", "contact-info", "gallery"],
            },
            features: {
              type: "Features",
              props: {
                id: "features",
                eyebrow: "Capability",
                headline: "Prompt allowed features render as cards",
                description: "The renderer should support the exact type emitted by the AI prompt.",
                columns: 3,
                items: [
                  { title: "Direct support", description: "No fallback component wrapper.", icon: "spark" },
                  { title: "Stable markup", description: "Keeps feature content visible.", icon: null },
                ],
              },
              children: [],
            },
            "contact-info": {
              type: "ContactInfo",
              props: {
                id: "contact",
                headline: "Talk to the studio",
                description: "Use real contact details from the generated spec.",
                phone: "+1 555 0100",
                email: "hello@example.test",
                address: "18 Market Street",
                variant: "cards",
              },
              children: [],
            },
            gallery: {
              type: "Gallery",
              props: {
                id: "gallery",
                headline: "Project images",
                description: "Uploaded photos should render as images.",
                images: [
                  { src: "/api/resources/one.png", alt: "First uploaded preview" },
                  { src: "/api/resources/two.png", alt: "Second uploaded preview" },
                ],
                variant: "grid",
              },
              children: [],
            },
          },
        },
      },
    },
  } as const;

  const html = renderNextAppSpecToStaticMarkup(spec as never);
  const css = createJsonRenderStaticStyles();

  assert(!html.includes('data-component="Features"'));
  assert(!html.includes('data-component="ContactInfo"'));
  assert(!html.includes('data-component="Gallery"'));
  assert(html.includes("Prompt allowed features render as cards"));
  assert(html.includes("sj-reveal"));
  assert(html.includes("data-reveal-group"));
  assert(html.includes("data-reveal-item"));
  assert(html.includes("sj-contact-info-list"));
  assert(html.includes("sj-contact-info-icon"));
  assert(html.includes("sj-contact-info-label"));
  assert(html.includes("sj-contact-info-value"));
  assert(html.includes(">EMAIL<"));
  assert(html.includes(">CALL<"));
  assert(html.includes(">STUDIO<"));
  assert(html.includes("hello@example.test"));
  assert(html.includes('src="/api/resources/one.png"'));
  assert(html.includes('alt="Second uploaded preview"'));
  assert(css.includes(".sj-reveal"));
  assert(css.includes(".is-visible"));
  assert(css.includes("prefers-reduced-motion"));
  assert(css.includes(".sj-button:hover"));

  const generated = await renderSpecToFiles(
    buildSiteJourneySpec({
      title: "Motion Template",
      description: "A preview site used to validate motion hooks.",
      websiteType: "Landing page",
      styleChoice: "Strong & Bold",
      contactInfo: {
        email: "hello@example.test",
      },
    }),
  );
  const previewScript = generated.find((file) => file.path === "script.js")?.content ?? "";

  assert(previewScript.includes("IntersectionObserver"));
  assert(previewScript.includes("sj-reveal"));
  assert(previewScript.includes("is-visible"));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
