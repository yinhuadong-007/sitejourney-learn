import assert from "node:assert/strict";
import { createJsonRenderStaticStyles, renderNextAppSpecToStaticMarkup } from "../src/lib/website-builder/render-spec-static";
import { buildSiteJourneySpec, renderSpecToFiles } from "../src/lib/website-builder/json-render-site";
import { renderPreviewDocument } from "../src/lib/site-preview";
import { resolveSiteThemeTokens } from "../src/lib/website-builder/site-theme-tokens";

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
              children: ["features", "contact-info", "gallery", "product-preview"],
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
            "product-preview": {
              type: "ProductPreview",
              props: {
                id: "product",
                eyebrow: "精选产品",
                headline: "品质好物，宠爱有加",
                description: "我们精选的宠物用品，让您的爱宠享受最好的。",
                image: null,
                images: [{ src: "/api/resources/home-builder/product.png", alt: "宠物用品展示" }],
                cards: [
                  { label: "宠物粮", value: "天然配方" },
                  { label: "玩具", value: "安全无毒" },
                ],
                variant: "gallery",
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
  assert(html.includes('src="/api/resources/home-builder/product.png"'));
  assert(html.includes("宠物用品展示"));
  assert(html.includes("sj-preview-gallery"));
  assert(css.includes(".sj-reveal"));
  assert(css.includes(".is-visible"));
  assert(css.includes("prefers-reduced-motion"));
  assert(css.includes(".sj-button:hover"));
  assert(!css.includes(".sj-card:before"));
  assert(css.includes(".sj-cta:before"));
  assert(css.includes(".sj-card:after"));
  assert(css.includes(".sj-gallery-item:after"));
  assert(css.includes(".sj-preview-gallery"));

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
  const previewHtml = renderPreviewDocument(generated);

  assert(previewScript.includes("IntersectionObserver"));
  assert(previewScript.includes("sj-reveal"));
  assert(previewScript.includes("is-visible"));
  assert(generated.find((file) => file.path === "index.html")?.content.includes("sj-eyebrow"));
  assert(generated.find((file) => file.path === "index.html")?.content.includes("sj-badge"));
  assert(previewHtml.includes('data-sitejourney-preview="editor-overrides"'));
  assert(previewHtml.includes(".sj-eyebrow,"));
  assert(previewHtml.includes(".sj-badge{"));

  const productWithoutImagesHtml = renderNextAppSpecToStaticMarkup({
    layouts: spec.layouts,
    routes: {
      "/": {
        layout: "main",
        metadata: { title: "No Preview Media", description: "Product preview without image assets" },
        page: {
          root: "landing-page",
          state: {},
          elements: {
            "landing-page": {
              type: "PageStack",
              props: {},
              children: ["product-empty"],
            },
            "product-empty": {
              type: "ProductPreview",
              props: {
                id: "product-empty",
                headline: "No media",
                description: "Cards only",
                image: null,
                images: [],
                cards: [{ label: "Only", value: "Text" }],
                variant: "gallery",
              },
              children: [],
            },
          },
        },
      },
    },
  } as never);
  assert(productWithoutImagesHtml.includes('id="product-empty"'));
  assert(!productWithoutImagesHtml.includes("sj-browser-preview"));
  assert(!productWithoutImagesHtml.includes("sj-preview-media"));

  const cleanTokens = resolveSiteThemeTokens({
    websiteType: "SaaS",
    styleChoice: "Clean & Modern",
    customColors: "",
  });
  assert.equal(cleanTokens.theme, "light");
  assert.equal(cleanTokens.backgroundStyle, "soft-grid");
  assert.equal(cleanTokens.surfaceStyle, "soft-card");
  assert.equal(cleanTokens.componentVariants.nav, "simple");

  const elegantTokens = resolveSiteThemeTokens({
    websiteType: "Design Studio",
    styleChoice: "Elegant & Refined",
    customColors: "rose",
  });
  assert.equal(elegantTokens.accent, "#f43f5e");
  assert.equal(elegantTokens.componentVariants.hero, "left-aligned");

  const elegantDefaultTokens = resolveSiteThemeTokens({
    websiteType: "AI SaaS",
    styleChoice: "Elegant & Refined",
    customColors: "",
  });
  assert.equal(elegantDefaultTokens.accent, "#f43f5e");

  const styledSpec = buildSiteJourneySpec({
    title: "Elegant Studio",
    description: "Refined portfolio website",
    websiteType: "Design Studio",
    styleChoice: "Elegant & Refined",
    customColors: "#22c55e",
  });
  const siteShell = styledSpec.spec.layouts?.main?.elements?.["site-shell"] as { props: Record<string, string> };
  const navBar = styledSpec.spec.layouts?.main?.elements?.["site-nav"] as { props: Record<string, string> };
  const hero = styledSpec.spec.routes?.["/"]?.page?.elements?.["hero-section"] as { props: Record<string, string> };
  const cta = styledSpec.spec.routes?.["/"]?.page?.elements?.["final-cta"] as { props: Record<string, string> };
  assert.equal(siteShell.props.theme, "light");
  assert.equal(siteShell.props.accent, "#22c55e");
  assert.equal(siteShell.props.surfaceStyle, "flat");
  assert.equal(navBar.props.variant, "centered");
  assert.equal(hero.props.variant, "left-aligned");
  assert.equal(cta.props.variant, "simple-panel");

  const styledHtml = renderNextAppSpecToStaticMarkup(styledSpec.spec, "/");
  assert(styledHtml.includes("--sj-accent:#22c55e"));
  assert(styledHtml.includes("--sj-radius:6px"));
  assert(styledHtml.includes("sj-shell-light"));
  assert(css.includes(".sj-shell[data-accent]"));
  assert(css.includes(".sj-nav-centered"));
  assert(css.includes(".sj-hero-left"));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
