import assert from "node:assert/strict";
import { ICONIFY_RUNTIME_URL, createJsonRenderStaticStyles, renderNextAppSpecToStaticMarkup } from "../src/lib/website-builder/render-spec-static";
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
            children: ["site-nav", "slot"],
          },
          "site-nav": {
            type: "NavBar",
            props: {
              brand: "Renderer Coverage",
              logoUrl: "/api/resources/home-builder/gift-box-732dd6d5-868b-4aca-a764-759a91b75277.png",
              logoAlt: "Renderer Coverage logo",
              links: [{ label: "Features", href: "#features" }],
              variant: "glass-sticky",
            },
            children: [],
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
              children: ["features", "bento", "contact-info", "gallery", "product-preview"],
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
                  { title: "Direct support", description: "No fallback component wrapper.", icon: "lucide:house" },
                  { title: "Legacy data hidden", description: "Old bare icon strings should be ignored.", icon: "home" },
                  { title: "Stable markup", description: "Keeps feature content visible.", icon: null },
                ],
              },
              children: [],
            },
            bento: {
              type: "BentoGrid",
              props: {
                id: "bento",
                headline: "Bento icons render as SVG",
                description: "Valid lucide names should render, legacy strings should not leak as text.",
                items: [
                  { title: "Merch", description: "Uses runtime icon rendering.", size: "large", icon: "lucide:shopping-bag" },
                  { title: "Legacy hidden", description: "Invalid icon names stay invisible.", size: "medium", icon: "utensils" },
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
  assert(html.includes('class="sj-brand-logo"'));
  assert(html.includes('src="/api/resources/home-builder/gift-box-732dd6d5-868b-4aca-a764-759a91b75277.png"'));
  assert(html.includes('alt="Renderer Coverage logo"'));
  assert(html.includes('width="34"'));
  assert(html.includes('height="34"'));
  assert(html.includes('style="width:34px;height:34px;object-fit:contain;flex:none"'));
  assert(html.includes("Prompt allowed features render as cards"));
  assert(html.includes('<iconify-icon icon="lucide:house"></iconify-icon>'));
  assert(html.includes('<iconify-icon icon="lucide:shopping-bag"></iconify-icon>'));
  assert(!html.includes(">home<"));
  assert(!html.includes(">utensils<"));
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
  assert(html.includes('id="features"'));
  assert(html.includes('id="bento"'));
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
  assert(css.includes("@media (max-width:900px){.sj-nav{position:sticky!important;top:0;z-index:10}}"));
  assert(css.includes(".sj-brand-logo,.sj-brand-mark{width:34px;height:34px"));
  assert(css.includes("iconify-icon{display:inline-block;width:1em;height:1em}"));
  assert(css.includes(".sj-card-icon iconify-icon{display:block;width:20px;height:20px}"));
  assert(css.includes(".sj-brand-mark-default{display:inline-flex"));
  assert(css.includes("background:transparent!important"));

  const fallbackLogoHtml = renderNextAppSpecToStaticMarkup({
    layouts: {
      main: {
        root: "site-shell",
        elements: {
          "site-shell": {
            type: "SiteShell",
            props: { title: "Fallback Brand", theme: "dark", accent: "blue" },
            children: ["site-nav", "slot"],
          },
          "site-nav": {
            type: "NavBar",
            props: {
              brand: "Fallback Brand",
              links: [{ label: "Home", href: "#home" }],
              variant: "glass-sticky",
            },
            children: [],
          },
          slot: { type: "Slot", props: {}, children: [] },
        },
      },
    },
    routes: {
      "/": {
        layout: "main",
        metadata: { title: "Fallback Brand", description: "Fallback nav icon" },
        page: { root: "page", state: {}, elements: { page: { type: "PageStack", props: {}, children: [] } } },
      },
    },
  } as never);
  assert(fallbackLogoHtml.includes("sj-brand-mark-default"));
  assert(fallbackLogoHtml.includes("<svg viewBox=\"0 0 24 24\""));
  assert(!fallbackLogoHtml.includes("sj-brand-logo"));

  const anchorFallbackHtml = renderNextAppSpecToStaticMarkup({
    layouts: {
      main: {
        root: "site-shell",
        elements: {
          "site-shell": {
            type: "SiteShell",
            props: { title: "Anchor Fallback", theme: "dark", accent: "blue" },
            children: ["site-nav", "slot"],
          },
          "site-nav": {
            type: "NavBar",
            props: {
              brand: "Anchor Fallback",
              links: [
                { label: "口碑", href: "#testimonials" },
                { label: "联系", href: "#contact" },
              ],
              primaryAction: { label: "预约咨询", href: "#contact" },
              variant: "glass-sticky",
            },
            children: [],
          },
          slot: { type: "Slot", props: {}, children: [] },
        },
      },
    },
    routes: {
      "/": {
        layout: "main",
        metadata: { title: "Anchor Fallback", description: "Fallback section ids" },
        page: {
          root: "page",
          state: {},
          elements: {
            page: {
              type: "PageStack",
              props: {},
              children: ["testimonials", "contact-form"],
            },
            testimonials: {
              type: "Testimonials",
              props: {
                headline: "口碑",
                items: [{ quote: "很好", author: "A", role: "B" }],
              },
              children: [],
            },
            "contact-form": {
              type: "ContactForm",
              props: {
                id: "message",
                headline: "联系",
                description: "留下信息",
                submitLabel: "预约咨询",
                fields: [],
                sideContent: { title: "联系方式", items: [] },
              },
              children: [],
            },
          },
        },
      },
    },
  } as never);
  assert(anchorFallbackHtml.includes('id="testimonials"'));
  assert(anchorFallbackHtml.includes('id="message"'));
  assert(anchorFallbackHtml.includes('data-sitejourney-anchor-alias="contact message"'));
  assert(anchorFallbackHtml.includes('href="#testimonials"'));
  assert(anchorFallbackHtml.includes('href="#contact"'));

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
  assert(generated.find((file) => file.path === "index.html")?.content.includes(ICONIFY_RUNTIME_URL));
  assert(generated.find((file) => file.path === "index.html")?.content.includes("lucide:sparkles"));
  assert(previewHtml.includes('data-sitejourney-preview="editor-overrides"'));
  assert(previewHtml.includes(ICONIFY_RUNTIME_URL));
  assert(previewHtml.includes(".sj-eyebrow,"));
  assert(previewHtml.includes(".sj-badge{"));
  assert(previewHtml.includes(".sj-nav{"));
  assert(previewHtml.includes("body > .site-header:first-child"));
  assert(previewHtml.includes("body > *:first-child > .site-header:first-child"));
  assert(previewHtml.includes("position:sticky !important"));
  assert(previewHtml.includes("backdrop-filter:blur(18px) saturate(1.2) !important"));
  assert(previewHtml.includes("box-shadow:0 16px 44px rgba(2,6,23,.22) !important"));

  const legacyPreviewHtml = renderPreviewDocument([
    {
      path: "index.html",
      content: `<!doctype html><html><head><title>Legacy</title></head><body><header class="site-header"><strong>Legacy Site</strong><nav><a href="#features">Features</a></nav></header><main><section style="height:2000px">Body</section></main></body></html>`,
    },
  ]);
  assert(legacyPreviewHtml.includes("body > .site-header:first-child"));
  assert(legacyPreviewHtml.includes(ICONIFY_RUNTIME_URL));
  assert(legacyPreviewHtml.includes("position:sticky !important"));
  assert(legacyPreviewHtml.includes("backdrop-filter:blur(18px) saturate(1.2) !important"));

  const wrappedLegacyPreviewHtml = renderPreviewDocument([
    {
      path: "index.html",
      content: `<!doctype html><html><head><title>Wrapped Legacy</title></head><body><div class="page-shell"><header class="site-header"><strong>Wrapped Site</strong><nav><a href="#features">Features</a></nav></header><main><section style="height:2000px">Body</section></main></div></body></html>`,
    },
  ]);
  assert(wrappedLegacyPreviewHtml.includes("body > *:first-child > .site-header:first-child"));
  assert(wrappedLegacyPreviewHtml.includes("position:sticky !important"));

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

  const imageBackedSpec = buildSiteJourneySpec({
    title: "Image Backed Site",
    description: "A landing page that should use Unsplash images in its shell and preview sections.",
    websiteType: "Landing page",
    styleChoice: "Strong & Bold",
    customColors: "",
    photoAssetUrls: [],
    contactInfo: {
      email: "image@example.test",
    },
  });
  const imageShell = imageBackedSpec.spec.layouts?.main?.elements?.["site-shell"] as { props: Record<string, unknown> };
  const imageHero = imageBackedSpec.spec.routes?.["/"]?.page?.elements?.["hero-section"] as { props: Record<string, unknown> };
  const imagePreview = imageBackedSpec.spec.routes?.["/"]?.page?.elements?.["preview-section"] as { props: Record<string, unknown> };
  const imageAssets = imageBackedSpec.spec as { assets?: { photos?: Array<{ url?: string; alt?: string; usage?: string }> } };
  assert((imageAssets.assets?.photos?.length ?? 0) > 0);
  assert(String(imageShell.props.backgroundImage && (imageShell.props.backgroundImage as { src?: string }).src).includes("images.unsplash.com"));
  assert(String((imageHero.props.visual as { src?: string }).src).includes("images.unsplash.com"));
  assert(
    imagePreview.props.variant === "gallery"
      ? Array.isArray(imagePreview.props.images) && (imagePreview.props.images as Array<{ src?: string }>).length > 0
      : String((imagePreview.props.image as { src?: string }).src).includes("images.unsplash.com"),
  );

  const imageHtml = renderNextAppSpecToStaticMarkup(imageBackedSpec.spec, "/");
  assert(imageHtml.includes("images.unsplash.com"));
  assert(imageHtml.includes("sj-shell-media"));
  assert(imageHtml.includes("sj-hero-image"));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
