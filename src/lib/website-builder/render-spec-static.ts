import type { Spec } from "@json-render/core";
import type { NextAppSpec, NextRouteSpec } from "@json-render/next";

type AnyProps = Record<string, unknown>;
type RenderElement = {
  type: string;
  props?: AnyProps;
  children?: unknown[];
};
type RenderFn = (props: AnyProps, children: string, renderChildren: () => string) => string;
type LinkItem = { label?: string; href?: string };
type CardItem = { title?: string; body?: string; description?: string; quote?: string; author?: string; role?: string; label?: string; value?: string };
type ImageItem = { src?: string; url?: string; alt?: string };

export const ICONIFY_RUNTIME_URL = "https://code.iconify.design/iconify-icon/3.0.0/iconify-icon.min.js";

function asString(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function asRecord(value: unknown): AnyProps {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as AnyProps) : {};
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function attr(name: string, value: string) {
  return value ? ` ${name}="${escapeHtml(value)}"` : "";
}

function styleAttr(style: string) {
  return style ? ` style="${escapeHtml(style)}"` : "";
}

function className(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function normalizeRuntimeIconName(value: unknown) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return /^lucide:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized) ? normalized : null;
}

function renderRuntimeIcon(value: unknown) {
  const icon = normalizeRuntimeIconName(value);
  return icon ? `<span class="sj-card-icon" aria-hidden="true"><iconify-icon icon="${escapeHtml(icon)}"></iconify-icon></span>` : "";
}

function sectionId(props: AnyProps, fallback: string) {
  return asString(props.id, fallback);
}

function sectionAnchorAliasProps(props: AnyProps, alias: string, fallbackId: string) {
  const id = asString(props.id, fallbackId);
  const aliases = new Set<string>();
  if (id !== alias) aliases.add(alias);
  if (asString(props.id) === "message" && alias === "contact") aliases.add("message");
  if (asString(props.id) === "contact" && alias === "message") aliases.add("contact");
  if (!aliases.size) return "";
  return ` data-sitejourney-anchor-alias="${escapeHtml([...aliases].join(" "))}"`;
}

function revealClass(...values: Array<string | false | null | undefined>) {
  return className(...values, "sj-reveal");
}

function revealItemAttrs(index: number) {
  return ` data-reveal-item="true" style="--sj-reveal-order:${index}"`;
}

function siteShellVars(props: AnyProps) {
  const theme = asString(props.theme, "dark");
  const accent = asString(props.accent, "#8b5cf6");
  const accent2 = asString(props.accent2, "#06b6d4");
  const accent3 = asString(props.accent3, "#f59e0b");
  const surfaceStyle = asString(props.surfaceStyle, theme === "dark" ? "glass" : "soft-card");
  const radius = asString(props.radius, theme === "dark" ? "8px" : "10px");
  const shadow = asString(props.shadow, theme === "dark" ? "strong" : "soft");

  const themeVars =
    theme === "light"
      ? [
          "--sj-bg:#f8fbff",
          "--sj-bg-soft:#ffffff",
          "--sj-text:#0f172a",
          "--sj-muted:#52607a",
          "--sj-line:rgba(15,23,42,.12)",
          "--sj-card:rgba(255,255,255,.88)",
          "--sj-card-strong:#ffffff",
        ]
      : [
          "--sj-bg:#070a16",
          "--sj-bg-soft:#10162a",
          "--sj-text:#eef2ff",
          "--sj-muted:#a6b0cf",
          "--sj-line:rgba(255,255,255,.12)",
          "--sj-card:rgba(255,255,255,.08)",
          "--sj-card-strong:rgba(255,255,255,.12)",
        ];

  const surfaceVars =
    surfaceStyle === "flat"
      ? ["--sj-card:#ffffff", "--sj-card-strong:#ffffff", "--sj-surface-blur:0px"]
      : surfaceStyle === "soft-card"
        ? ["--sj-card:rgba(255,255,255,.92)", "--sj-card-strong:#ffffff", "--sj-surface-blur:0px"]
        : ["--sj-surface-blur:18px"];

  const shadowVars =
    shadow === "subtle"
      ? ["--sj-shadow:0 14px 38px rgba(15,23,42,.08)"]
      : shadow === "soft"
        ? ["--sj-shadow:0 24px 68px rgba(15,23,42,.12)"]
        : ["--sj-shadow:0 24px 80px rgba(0,0,0,.2)"];

  return [...themeVars, ...surfaceVars, ...shadowVars, `--sj-accent:${accent}`, `--sj-accent-2:${accent2}`, `--sj-accent-3:${accent3}`, `--sj-radius:${radius}`].join(";");
}

function ctaLink(value: unknown, fallbackLabel: string) {
  const record = asRecord(value);
  return {
    label: asString(record.label, fallbackLabel),
    href: asString(record.href, "#message"),
  };
}

function sectionHeader(props: AnyProps) {
  const eyebrow = asString(props.eyebrow);
  const headline = asString(props.headline, asString(props.heading));
  const description = asString(props.description, asString(props.body));

  return `<div class="sj-section-head">${eyebrow ? `<p class="sj-eyebrow" data-reveal-item="true" style="--sj-reveal-order:0">${escapeHtml(eyebrow)}</p>` : ""}${headline ? `<h2 data-reveal-item="true" style="--sj-reveal-order:1">${escapeHtml(headline)}</h2>` : ""}${description ? `<p data-reveal-item="true" style="--sj-reveal-order:2">${escapeHtml(description)}</p>` : ""}</div>`;
}

function renderBrandMedia(props: AnyProps, brand: string) {
  const logoUrl = asString(props.logoUrl);
  const logoAlt = asString(props.logoAlt, `${brand} logo`);
  if (logoUrl) {
    return `<img class="sj-brand-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(logoAlt)}" width="34" height="34" style="width:34px;height:34px;object-fit:contain;flex:none" loading="eager" decoding="async" />`;
  }
  return `<span class="sj-brand-mark sj-brand-mark-default" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.94 15.06 8.5 18.5l-1.44-3.44L3.62 13.6l3.44-1.44L8.5 8.72l1.44 3.44 3.44 1.44z"/><path d="m17.5 6.5-.77 1.83-1.83.77 1.83.77.77 1.83.77-1.83 1.83-.77-1.83-.77z"/><path d="m15 17-.54 1.29-1.29.54 1.29.54L15 20.66l.54-1.29 1.29-.54-1.29-.54z"/></svg></span>`;
}

const registry: Record<string, RenderFn> = {
  SiteShell(props, children) {
    const classes = className(
      "sj-shell",
      asString(props.theme) === "light" && "sj-shell-light",
      asString(props.theme) === "dark" && "sj-shell-dark",
      asString(props.backgroundStyle) === "clean" && "sj-bg-clean",
      asString(props.backgroundStyle) === "soft-grid" && "sj-bg-soft-grid",
      asString(props.backgroundStyle) === "gradient-mesh" && "sj-gradient-mesh",
      asString(props.surfaceStyle) === "glass" && "sj-surface-glass",
      asString(props.surfaceStyle) === "soft-card" && "sj-surface-soft-card",
      asString(props.surfaceStyle) === "flat" && "sj-surface-flat",
    );
    const backgroundImage = asRecord(props.backgroundImage);
    const backgroundImageSrc = asString(backgroundImage?.src, asString(backgroundImage?.url));
    const backgroundImageAlt = asString(backgroundImage?.alt, "Background image");
    const backgroundImageHtml = backgroundImageSrc
      ? `<div class="sj-shell-media" aria-hidden="true"><img src="${escapeHtml(backgroundImageSrc)}" alt="${escapeHtml(backgroundImageAlt)}" loading="eager" decoding="async" /></div>`
      : "";
    return `<div class="${classes}" data-accent="${escapeHtml(asString(props.accent, "blue"))}"${styleAttr(siteShellVars(props))}>${backgroundImageHtml}<div class="sj-shell-content">${children}</div></div>`;
  },
  NavBar(props) {
    const links = asArray<LinkItem>(props.links);
    const action = asRecord(props.primaryAction);
    const brand = asString(props.brand, asString(props.title, "SiteJourney"));
    const linkHtml = links.map((link, index) => `<a${revealItemAttrs(index + 1)} href="${escapeHtml(asString(link.href, "#"))}">${escapeHtml(asString(link.label, "Link"))}</a>`).join("");
    const actionHtml = action.label
      ? `<a class="sj-nav-action" data-reveal-item="true" style="--sj-reveal-order:${links.length + 1}" href="${escapeHtml(asString(action.href, "#message"))}">${escapeHtml(asString(action.label, "Start"))}</a>`
      : "";

    return `<header class="${revealClass("sj-nav", asString(props.variant) === "glass-sticky" && "sj-nav-glass", asString(props.variant) === "centered" && "sj-nav-centered", asString(props.variant) === "simple" && "sj-nav-simple")}" data-reveal-group="true"><a class="sj-brand" data-reveal-item="true" style="--sj-reveal-order:0" href="/">${renderBrandMedia(props, brand)}<strong>${escapeHtml(brand)}</strong></a><nav>${linkHtml}</nav>${actionHtml}</header>`;
  },
  Footer(props) {
    const links = asArray<LinkItem>(props.links);
    const linkHtml = links.map((link, index) => `<a${revealItemAttrs(index + 1)} href="${escapeHtml(asString(link.href, "#"))}">${escapeHtml(asString(link.label, "Link"))}</a>`).join("");
    const copyright = asString(props.copyright).replace(String.fromCharCode(28431), "漏");
    return `<footer class="${revealClass("sj-footer")}" data-reveal-group="true"><div data-reveal-item="true" style="--sj-reveal-order:0"><strong>${escapeHtml(asString(props.brand, "SiteJourney"))}</strong><p>${escapeHtml(asString(props.text, "Generated by SiteJourney AI"))}</p></div><nav>${linkHtml}</nav>${copyright ? `<small data-reveal-item="true" style="--sj-reveal-order:${links.length + 1}">${escapeHtml(copyright)}</small>` : ""}</footer>`;
  },
  Slot(_props, children) {
    return children;
  },
  Page(_props, children) {
    return `<main class="sj-page">${children}</main>`;
  },
  PageStack(props, children) {
    const classes = className("sj-page-stack", asString(props.background) === "dark-gradient" && "sj-page-dark");
    return `<main class="${classes}">${children}</main>`;
  },
  Hero(props) {
    const primary = ctaLink(props.primaryCta ?? props.cta, asString(props.cta, "Start the conversation"));
    const secondary = ctaLink(props.secondaryCta, "Learn more");
    const visual = asRecord(props.visual);
    const highlights = asArray<string>(props.highlights);
    const badge = asString(props.badge, asString(props.eyebrow));
    const headline = asString(props.headline, asString(props.heading));
    const description = asString(props.description, asString(props.body));
    const classes = className(
      "sj-hero",
      asString(props.variant) === "centered-gradient" && "sj-hero-gradient",
      asString(props.variant) === "left-aligned" && "sj-hero-left",
      asString(props.variant) === "split-visual" && "sj-hero-split",
    );
    const secondaryCta = props.secondaryCta ? `<a class="sj-button sj-button-secondary" href="${escapeHtml(secondary.href)}">${escapeHtml(secondary.label)}</a>` : "";
    const highlightHtml = highlights.length
      ? `<ul class="sj-highlights" data-reveal-item="true" style="--sj-reveal-order:4">${highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      : "";
    const visualSrc = asString(visual.src, asString(visual.url));
    const visualType = asString(visual.type);
    const visualHtml =
      visualType === "image" && visualSrc
        ? `<figure class="sj-visual sj-hero-image${asString(visual.style) === "rounded-photo" ? " sj-hero-image-rounded" : ""}"><img src="${escapeHtml(visualSrc)}" alt="${escapeHtml(asString(visual.alt, "Hero image"))}" loading="eager" decoding="async" />${visual.title || visual.subtitle ? `<figcaption><strong>${escapeHtml(asString(visual.title, "Preview"))}</strong>${visual.subtitle ? `<span>${escapeHtml(asString(visual.subtitle))}</span>` : ""}</figcaption>` : ""}</figure>`
        : visual.title || visual.subtitle
          ? `<aside class="sj-visual"><div class="sj-window-bar"><span></span><span></span><span></span></div><strong>${escapeHtml(asString(visual.title, "Preview"))}</strong><p>${escapeHtml(asString(visual.subtitle))}</p></aside>`
          : "";

    return `<section class="${revealClass(classes)}" data-reveal-group="true"><div class="sj-hero-copy">${badge ? `<span class="sj-badge" data-reveal-item="true" style="--sj-reveal-order:0">${escapeHtml(badge)}</span>` : ""}<h1 data-reveal-item="true" style="--sj-reveal-order:1">${escapeHtml(headline)}</h1>${description ? `<p data-reveal-item="true" style="--sj-reveal-order:2">${escapeHtml(description)}</p>` : ""}<div class="sj-actions" data-reveal-item="true" style="--sj-reveal-order:3"><a class="sj-button sj-button-primary" href="${escapeHtml(primary.href)}">${escapeHtml(primary.label)}</a>${secondaryCta}</div>${highlightHtml}</div>${visualHtml ? `<div data-reveal-item="true" style="--sj-reveal-order:5">${visualHtml}</div>` : ""}</section>`;
  },
  LogoWall(props) {
    const logos = asArray<string>(props.logos);
    return `<section class="${revealClass("sj-logo-wall")}" data-reveal-group="true">${props.eyebrow ? `<p class="sj-eyebrow" data-reveal-item="true" style="--sj-reveal-order:0">${escapeHtml(asString(props.eyebrow))}</p>` : ""}<div>${logos.map((logo, index) => `<span${revealItemAttrs(index + 1)}>${escapeHtml(logo)}</span>`).join("")}</div></section>`;
  },
  FeatureGrid(props) {
    const items = asArray<CardItem>(props.items);
    return `<section class="${revealClass("sj-section", "sj-feature-grid", asString(props.variant) === "simple" && "sj-feature-simple")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-grid">${items
      .map((item, index) => `<article class="sj-card" data-index="${index}"${revealItemAttrs(index + 3)}><h3>${escapeHtml(asString(item.title, asString(item.label, "Feature")))}</h3><p>${escapeHtml(asString(item.body, asString(item.description, asString(item.value))))}</p></article>`)
      .join("")}</div></section>`;
  },
  Features(props) {
    const items = asArray<CardItem & { icon?: string }>(props.items);
    const columns = Number(props.columns);
    const gridClass = columns >= 3 ? "sj-grid-three" : "";
    return `<section${attr("id", sectionId(props, "features"))} class="${revealClass("sj-section", "sj-feature-grid", asString(props.variant) === "simple" && "sj-feature-simple")}" data-reveal-group="true">${sectionHeader(props)}<div class="${className("sj-grid", gridClass)}">${items
      .map((item, index) => `<article class="sj-card" data-index="${index}"${revealItemAttrs(index + 3)}>${renderRuntimeIcon(item.icon)}<h3>${escapeHtml(asString(item.title, asString(item.label, "Feature")))}</h3><p>${escapeHtml(asString(item.body, asString(item.description, asString(item.value))))}</p></article>`)
      .join("")}</div></section>`;
  },
  BentoGrid(props) {
    const items = asArray<CardItem & { size?: string; icon?: string }>(props.items);
    return `<section${attr("id", sectionId(props, "bento"))} class="${revealClass("sj-section", "sj-bento")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-bento-grid">${items
      .map((item, index) => `<article class="${className("sj-card", item.size === "large" && "sj-card-large")}" data-index="${index}"${revealItemAttrs(index + 3)}>${renderRuntimeIcon(item.icon)}<h3>${escapeHtml(asString(item.title))}</h3><p>${escapeHtml(asString(item.description, asString(item.body)))}</p></article>`)
      .join("")}</div></section>`;
  },
  Steps(props) {
    const steps = asArray<CardItem>(props.steps);
    return `<section${attr("id", sectionId(props, "steps"))} class="${revealClass("sj-section", "sj-steps")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-grid sj-grid-three">${steps
      .map((step, index) => `<article class="sj-card"${revealItemAttrs(index + 3)}><span class="sj-step-number">${index + 1}</span><h3>${escapeHtml(asString(step.title))}</h3><p>${escapeHtml(asString(step.description, asString(step.body)))}</p></article>`)
      .join("")}</div></section>`;
  },
  ProductPreview(props) {
    const cards = asArray<CardItem>(props.cards);
    const variant = asString(props.variant, "floating-browser");
    const image = asRecord(props.image);
    const images = asArray<ImageItem>(props.images).filter((item) => asString(item.src, asString(item.url)).length > 0);
    const previewMedia =
      variant === "gallery" && images.length > 0
        ? `<div class="sj-preview-gallery">${images
            .map((item, index) => {
              const src = asString(item.src, asString(item.url));
              return `<figure class="sj-gallery-item"${revealItemAttrs(index + 3)}><img src="${escapeHtml(src)}" alt="${escapeHtml(asString(item.alt, "Preview image"))}" loading="lazy" /><figcaption>${escapeHtml(asString(item.alt))}</figcaption></figure>`;
            })
            .join("")}</div>`
        : asString(image.src, asString(image.url))
          ? `<figure class="sj-preview-figure"><img src="${escapeHtml(asString(image.src, asString(image.url)))}" alt="${escapeHtml(asString(image.alt, "Preview image"))}" loading="lazy" /></figure>`
          : "";

    return `<section${attr("id", sectionId(props, "product"))} class="${revealClass("sj-section", "sj-preview")}" data-reveal-group="true"><div data-reveal-item="true" style="--sj-reveal-order:0">${sectionHeader(props)}<div class="sj-mini-grid">${cards.map((card, index) => `<div class="sj-mini-card"${revealItemAttrs(index + 3)}><span>${escapeHtml(asString(card.label))}</span><strong>${escapeHtml(asString(card.value))}</strong></div>`).join("")}</div></div>${previewMedia ? `<div class="sj-preview-media" data-reveal-item="true" style="--sj-reveal-order:2">${previewMedia}</div>` : ""}</section>`;
  },
  Testimonials(props) {
    const items = asArray<CardItem>(props.items);
    return `<section${attr("id", sectionId(props, "testimonials"))} class="${revealClass("sj-section", "sj-testimonials")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-grid sj-grid-three">${items
      .map((item, index) => `<blockquote class="sj-card"${revealItemAttrs(index + 3)}><p>${escapeHtml(asString(item.quote))}</p><div class="sj-testimonial-meta"><strong>${escapeHtml(asString(item.author))}</strong><span>${escapeHtml(asString(item.role))}</span></div></blockquote>`)
      .join("")}</div></section>`;
  },
  CTA(props) {
    const primary = ctaLink(props.primaryCta, "Start");
    const secondary = ctaLink(props.secondaryCta, "Learn more");
    const secondaryCta = props.secondaryCta ? `<a class="sj-button sj-button-secondary" href="${escapeHtml(secondary.href)}">${escapeHtml(secondary.label)}</a>` : "";
    return `<section class="${revealClass("sj-section", "sj-cta", asString(props.variant) === "simple-panel" && "sj-cta-simple")}" data-reveal-group="true"><h2 data-reveal-item="true" style="--sj-reveal-order:0">${escapeHtml(asString(props.headline))}</h2><p data-reveal-item="true" style="--sj-reveal-order:1">${escapeHtml(asString(props.description))}</p><div class="sj-actions" data-reveal-item="true" style="--sj-reveal-order:2"><a class="sj-button sj-button-primary" href="${escapeHtml(primary.href)}">${escapeHtml(primary.label)}</a>${secondaryCta}</div></section>`;
  },
  ContactForm(props) {
    const fields = asArray<AnyProps>(props.fields);
    const sideContent = asRecord(props.sideContent);
    const fieldHtml = fields
      .map((field) => {
        const label = asString(field.label);
        const placeholder = asString(field.placeholder);
        const name = asString(field.name, label);
        if (field.type === "textarea") return `<label><span>${escapeHtml(label)}</span><textarea name="${escapeHtml(name)}" placeholder="${escapeHtml(placeholder)}"></textarea></label>`;
        if (field.type === "select") {
          const options = asArray<LinkItem & { value?: string }>(field.options)
            .map((option) => `<option value="${escapeHtml(asString(option.value, asString(option.label)))}">${escapeHtml(asString(option.label))}</option>`)
            .join("");
          return `<label><span>${escapeHtml(label)}</span><select name="${escapeHtml(name)}"><option value="" disabled selected>${escapeHtml(placeholder || "Choose one")}</option>${options}</select></label>`;
        }
        return `<label><span>${escapeHtml(label)}</span><input name="${escapeHtml(name)}" type="${escapeHtml(asString(field.type, "text"))}" placeholder="${escapeHtml(placeholder)}" /></label>`;
      })
      .join("");
    const sideItems = asArray<string>(sideContent.items).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const id = sectionId(props, "contact");
    const aliasAttr = sectionAnchorAliasProps(props, "contact", "contact");
    return `<section${attr("id", id)}${aliasAttr} class="${revealClass("sj-section", "sj-contact")}" data-reveal-group="true"><div data-reveal-item="true" style="--sj-reveal-order:0">${sectionHeader(props)}<form class="sj-form">${fieldHtml}<button type="button" class="sj-button sj-button-primary">${escapeHtml(asString(props.submitLabel, "Submit"))}</button></form></div><aside class="sj-card sj-side-card" data-reveal-item="true" style="--sj-reveal-order:1"><h3>${escapeHtml(asString(sideContent.title, "What happens next?"))}</h3><ul>${sideItems}</ul></aside></section>`;
  },
  FAQ(props) {
    const items = asArray<{ question?: string; answer?: string }>(props.items);
    return `<section${attr("id", sectionId(props, "faq"))} class="${revealClass("sj-section", "sj-faq")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-faq-list">${items
      .map((item, index) => `<details${index === 0 ? " open" : ""}${revealItemAttrs(index + 3)}><summary>${escapeHtml(asString(item.question))}</summary><p>${escapeHtml(asString(item.answer))}</p></details>`)
      .join("")}</div></section>`;
  },
  ContactInfo(props) {
    const contactItems = [
      { label: "EMAIL", icon: "mail", value: asString(props.email) },
      { label: "CALL", icon: "phone", value: asString(props.phone) },
      { label: "STUDIO", icon: "pin", value: asString(props.address) },
    ].filter((item) => item.value);
    const itemsHtml = contactItems
      .map((item, index) => `<article class="sj-contact-info-item"${revealItemAttrs(index + 3)}><span class="sj-contact-info-icon" data-icon="${escapeHtml(item.icon)}"></span><div><span class="sj-contact-info-label">${escapeHtml(item.label)}</span><strong class="sj-contact-info-value">${escapeHtml(item.value)}</strong></div></article>`)
      .join("");
    return `<section${attr("id", asString(props.id))} class="${revealClass("sj-section", "sj-contact-info")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-contact-info-list">${itemsHtml}</div></section>`;
  },
  Gallery(props) {
    const images = asArray<ImageItem>(props.images);
    const imageHtml = images
      .map((image, index) => {
        const src = asString(image.src, asString(image.url));
        if (!src) return "";
        return `<figure class="sj-gallery-item"${revealItemAttrs(index + 3)}><img src="${escapeHtml(src)}" alt="${escapeHtml(asString(image.alt, "Gallery image"))}" loading="lazy" /><figcaption>${escapeHtml(asString(image.alt))}</figcaption></figure>`;
      })
      .join("");
    return `<section${attr("id", asString(props.id))} class="${revealClass("sj-section", "sj-gallery")}" data-reveal-group="true">${sectionHeader(props)}<div class="sj-gallery-grid">${imageHtml}</div></section>`;
  },
};

function mergeRouteWithLayout(appSpec: NextAppSpec, route: NextRouteSpec): Spec {
  const page = route.page;
  const layout = route.layout ? appSpec.layouts?.[route.layout] : null;
  if (!layout) return page;

  const elements: Spec["elements"] = {
    ...layout.elements,
    ...page.elements,
  };

  for (const [key, element] of Object.entries(elements)) {
    if (element.type === "Slot") {
      elements[key] = { ...element, children: [page.root] };
    }
  }

  return {
    root: layout.root,
    state: { ...(appSpec.state ?? {}), ...(page.state ?? {}) },
    elements,
  };
}

function pickRoute(appSpec: NextAppSpec, routePath = "/") {
  return appSpec.routes[routePath] ?? Object.values(appSpec.routes)[0] ?? null;
}

function renderElement(spec: Spec, key: string): string {
  const element = spec.elements[key] as RenderElement | undefined;
  if (!element) return "";

  const renderChildren = () =>
    asArray<string>(element.children)
      .map((childKey) => renderElement(spec, childKey))
      .join("");
  const renderer = registry[element.type];
  if (!renderer) {
    return `<section class="sj-section sj-card" data-component="${escapeHtml(element.type)}"><h2>${escapeHtml(element.type)}</h2>${renderChildren()}</section>`;
  }

  return renderer(asRecord(element.props), renderChildren(), renderChildren);
}

export function renderNextAppSpecToStaticMarkup(appSpec: NextAppSpec, routePath = "/") {
  const route = pickRoute(appSpec, routePath);
  if (!route) return "";

  const spec = mergeRouteWithLayout(appSpec, route);
  return renderElement(spec, spec.root);
}

export function createJsonRenderStaticStyles() {
  const baseStyles = `:root{color-scheme:light dark;--sj-bg:#070a16;--sj-bg-soft:#10162a;--sj-text:#eef2ff;--sj-muted:#a6b0cf;--sj-line:rgba(255,255,255,.12);--sj-card:rgba(255,255,255,.08);--sj-card-strong:rgba(255,255,255,.12);--sj-accent:#8b5cf6;--sj-accent-2:#06b6d4;--sj-accent-3:#f59e0b;--sj-radius:8px;--sj-shadow:0 24px 80px rgba(0,0,0,.2);--sj-surface-blur:18px}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--sj-bg);color:var(--sj-text)}a{color:inherit;text-decoration:none}iconify-icon{display:inline-block;width:1em;height:1em}.sj-shell{min-height:100vh;position:relative;overflow:hidden;background:var(--sj-bg);color:var(--sj-text)}.sj-shell[data-accent]{color:var(--sj-text)}.sj-shell-content{position:relative;z-index:1}.sj-shell-media{position:absolute;inset:0;pointer-events:none;overflow:hidden}.sj-shell-media img{display:block;width:100%;height:100%;object-fit:cover;opacity:.18;filter:saturate(1.08) contrast(.95)}.sj-shell-media:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--sj-bg) 22%,transparent),transparent 30%,color-mix(in srgb,var(--sj-bg) 58%,transparent))}.sj-shell-light .sj-shell-media img{opacity:.22}.sj-shell-dark .sj-shell-media img{opacity:.14}.sj-shell-light{background:linear-gradient(180deg,#f8fbff 0%,#eef4ff 100%)}.sj-shell-dark{background:radial-gradient(circle at 20% 0%,color-mix(in srgb,var(--sj-accent) 32%,transparent),transparent 32%),radial-gradient(circle at 82% 12%,color-mix(in srgb,var(--sj-accent-2) 28%,transparent),transparent 28%),linear-gradient(180deg,#070a16 0%,#111827 58%,#080b13 100%)}.sj-bg-clean{background:var(--sj-bg)}.sj-bg-soft-grid{background-image:linear-gradient(rgba(148,163,184,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.08) 1px,transparent 1px);background-size:32px 32px}.sj-gradient-mesh{background-image:radial-gradient(circle at 18% 0%,color-mix(in srgb,var(--sj-accent) 22%,transparent),transparent 28%),radial-gradient(circle at 80% 12%,color-mix(in srgb,var(--sj-accent-2) 18%,transparent),transparent 24%)}.sj-nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:18px 8vw;border-bottom:1px solid var(--sj-line);background:color-mix(in srgb,var(--sj-bg) 82%,transparent);backdrop-filter:blur(var(--sj-surface-blur))}.sj-nav-simple{background:transparent;backdrop-filter:none}.sj-nav-centered{justify-content:center;gap:34px}.sj-nav-centered .sj-brand{margin-right:auto}.sj-nav-centered .sj-nav-action{margin-left:auto}.sj-brand{display:flex;align-items:center;gap:12px;font-weight:900}.sj-brand-logo,.sj-brand-mark{width:34px;height:34px;border-radius:calc(var(--sj-radius) + 2px);flex:none}.sj-brand-logo{display:block;object-fit:contain;background:rgba(255,255,255,.96);padding:4px;box-shadow:0 0 24px rgba(255,255,255,.14)}.sj-brand-mark{background:linear-gradient(135deg,var(--sj-accent),var(--sj-accent-2));box-shadow:0 0 30px color-mix(in srgb,var(--sj-accent) 38%,transparent);transition:transform .35s ease,filter .35s ease}.sj-nav nav,.sj-footer nav{display:flex;flex-wrap:wrap;gap:18px;color:var(--sj-muted);font-size:14px}.sj-nav-action,.sj-button{display:inline-flex;align-items:center;justify-content:center;border-radius:var(--sj-radius);font-weight:800}.sj-nav-action{padding:10px 14px;background:color-mix(in srgb,var(--sj-card) 96%,transparent);border:1px solid var(--sj-line)}.sj-page-stack{overflow:hidden}.sj-page-dark{background:transparent}.sj-hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(280px,.75fr);align-items:center;gap:44px;min-height:680px;padding:84px 8vw}.sj-hero-gradient{text-align:left}.sj-hero-left{grid-template-columns:minmax(0,1.2fr) minmax(260px,.65fr);align-items:end}.sj-hero-split .sj-hero-copy{max-width:640px}.sj-hero-copy{max-width:880px}.sj-badge,.sj-eyebrow{display:inline-flex;width:max-content;border:1px solid color-mix(in srgb,var(--sj-accent) 35%,transparent);border-radius:999px;background:color-mix(in srgb,var(--sj-accent) 14%,transparent);padding:8px 13px;color:color-mix(in srgb,var(--sj-accent) 68%,white);font-size:13px;font-weight:800}.sj-hero h1{margin:24px 0 18px;font-size:clamp(44px,7vw,92px);line-height:.95;letter-spacing:0}.sj-hero-left h1{max-width:12ch}.sj-hero p,.sj-section-head p,.sj-cta p{color:var(--sj-muted);font-size:18px;line-height:1.75;max-width:760px}.sj-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}.sj-button{min-height:44px;padding:12px 18px;border:1px solid var(--sj-line)}.sj-button-primary{background:linear-gradient(135deg,var(--sj-accent),var(--sj-accent-2));color:white;box-shadow:0 12px 34px color-mix(in srgb,var(--sj-accent-2) 22%,transparent)}.sj-button-secondary{background:color-mix(in srgb,var(--sj-card) 92%,transparent);color:var(--sj-text)}.sj-highlights{display:flex;flex-wrap:wrap;gap:12px;margin:26px 0 0;padding:0;list-style:none;color:color-mix(in srgb,var(--sj-text) 88%,var(--sj-accent-2))}.sj-highlights li{border:1px solid var(--sj-line);border-radius:999px;padding:8px 12px;background:color-mix(in srgb,var(--sj-card) 88%,transparent)}.sj-visual,.sj-browser-preview,.sj-card,.sj-side-card,details{border:1px solid var(--sj-line);border-radius:var(--sj-radius);background:var(--sj-card);box-shadow:var(--sj-shadow);backdrop-filter:blur(var(--sj-surface-blur))}.sj-surface-flat .sj-visual,.sj-surface-flat .sj-browser-preview,.sj-surface-flat .sj-card,.sj-surface-flat .sj-side-card,.sj-surface-flat details{backdrop-filter:none}.sj-visual{padding:26px;min-height:260px}.sj-hero-image{padding:0;overflow:hidden;min-height:360px;position:relative}.sj-hero-image img{display:block;width:100%;height:100%;object-fit:cover}.sj-hero-image figcaption{position:absolute;left:20px;right:20px;bottom:20px;display:grid;gap:6px;padding:16px 18px;border-radius:calc(var(--sj-radius) - 1px);background:color-mix(in srgb,var(--sj-bg) 56%,transparent);backdrop-filter:blur(12px);box-shadow:0 18px 44px rgba(0,0,0,.16)}.sj-hero-image figcaption strong{display:block;font-size:20px}.sj-hero-image figcaption span{color:var(--sj-muted);font-size:14px;line-height:1.5}.sj-window-bar{display:flex;gap:7px;margin-bottom:24px}.sj-window-bar span{width:10px;height:10px;border-radius:50%;background:color-mix(in srgb,var(--sj-text) 35%,transparent)}.sj-visual strong{display:block;font-size:24px}.sj-logo-wall,.sj-section{padding:72px 8vw}.sj-logo-wall{text-align:center}.sj-logo-wall>div{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:18px}.sj-logo-wall span{border:1px solid var(--sj-line);border-radius:999px;padding:10px 16px;background:color-mix(in srgb,var(--sj-card) 88%,transparent);color:var(--sj-muted);font-weight:800}.sj-section-head{max-width:820px;margin:0 auto 34px;text-align:center}.sj-section-head h2,.sj-cta h2{margin:14px 0 12px;font-size:clamp(30px,4.5vw,56px);line-height:1.05}.sj-section-head p,.sj-cta p{margin-left:auto;margin-right:auto}.sj-grid,.sj-bento-grid{display:grid;gap:20px}.sj-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sj-grid-three{grid-template-columns:repeat(3,minmax(0,1fr))}.sj-bento-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.sj-card{padding:24px}.sj-card-large{grid-column:span 2}.sj-card h3{margin:10px 0 10px;font-size:22px}.sj-card p,.sj-card li,details p{color:var(--sj-muted);line-height:1.65}.sj-card-icon,.sj-step-number{display:inline-flex;width:36px;height:36px;align-items:center;justify-content:center;border-radius:calc(var(--sj-radius) - 1px);background:color-mix(in srgb,var(--sj-accent) 18%,transparent);color:color-mix(in srgb,var(--sj-accent) 72%,white);font-weight:900}.sj-card-icon iconify-icon{display:block;width:20px;height:20px}.sj-feature-simple .sj-card{padding:18px 0;background:transparent;box-shadow:none;border-left:0;border-right:0;border-top:0;border-radius:0}.sj-preview{display:grid;grid-template-columns:minmax(0,.8fr) minmax(320px,1fr);gap:28px;align-items:center}.sj-mini-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sj-mini-card{border:1px solid var(--sj-line);border-radius:var(--sj-radius);padding:14px;background:color-mix(in srgb,var(--sj-card) 90%,transparent)}.sj-mini-card span{display:block;color:var(--sj-muted);font-size:13px}.sj-browser-preview{min-height:360px;padding:24px;background:linear-gradient(135deg,color-mix(in srgb,var(--sj-card) 92%,transparent),color-mix(in srgb,var(--sj-card-strong) 72%,transparent))}.sj-browser-lines{display:grid;gap:14px}.sj-browser-lines i{display:block;height:54px;border-radius:var(--sj-radius);background:color-mix(in srgb,var(--sj-text) 8%,transparent)}.sj-testimonials blockquote{margin:0}.sj-testimonial-meta{margin-top:18px}.sj-testimonial-meta span{display:block;color:var(--sj-muted)}.sj-cta{margin:72px 8vw;padding:48px;text-align:center;border:1px solid color-mix(in srgb,var(--sj-accent) 28%,transparent);border-radius:var(--sj-radius);background:linear-gradient(135deg,color-mix(in srgb,var(--sj-accent) 22%,transparent),color-mix(in srgb,var(--sj-accent-2) 14%,transparent))}.sj-cta-simple{background:var(--sj-card-strong);border-color:var(--sj-line)}.sj-cta .sj-actions{justify-content:center}.sj-contact{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.45fr);gap:24px}.sj-contact .sj-section-head{text-align:left;margin-left:0}.sj-form{display:grid;gap:14px}.sj-form label{display:grid;gap:7px;color:var(--sj-muted);font-weight:700}.sj-form input,.sj-form textarea,.sj-form select{width:100%;border:1px solid var(--sj-line);border-radius:var(--sj-radius);background:color-mix(in srgb,var(--sj-bg-soft) 88%,transparent);color:var(--sj-text);padding:12px;font:inherit}.sj-form textarea{min-height:120px;resize:vertical}.sj-side-card ul{padding-left:20px}.sj-faq-list{max-width:880px;margin:0 auto;display:grid;gap:12px}details{padding:18px 20px}summary{cursor:pointer;font-weight:800}.sj-footer{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;padding:36px 8vw;border-top:1px solid var(--sj-line);background:color-mix(in srgb,var(--sj-bg) 82%,transparent);color:var(--sj-muted)}.sj-footer strong{color:var(--sj-text)}.sj-footer p{margin:8px 0 0}.sj-footer small{max-width:220px;text-align:right}@media (max-width:900px){.sj-nav{position:relative;align-items:flex-start;flex-direction:column}.sj-nav-centered{align-items:flex-start}.sj-nav-centered .sj-brand,.sj-nav-centered .sj-nav-action{margin:0}.sj-hero,.sj-preview,.sj-contact{grid-template-columns:1fr}.sj-grid,.sj-grid-three,.sj-bento-grid{grid-template-columns:1fr}.sj-card-large{grid-column:auto}.sj-footer{flex-direction:column}.sj-footer small{text-align:left}.sj-hero{min-height:auto;padding-top:56px}.sj-hero h1{font-size:clamp(38px,13vw,64px)}}`;
  const contentStyles = `.sj-contact-info .sj-section-head{margin-bottom:32px}.sj-contact-info-list{display:grid;gap:26px;width:min(100%,440px);margin:0 auto}.sj-contact-info-item{display:grid;grid-template-columns:48px minmax(0,1fr);gap:24px;align-items:center}.sj-contact-info-icon{position:relative;display:inline-flex;width:48px;height:48px;align-items:center;justify-content:center;border:1px solid var(--sj-line);border-radius:999px;background:color-mix(in srgb,var(--sj-card) 92%,transparent);box-shadow:var(--sj-shadow)}.sj-contact-info-icon:before{color:var(--sj-accent-3);font-size:22px;line-height:1}.sj-contact-info-icon[data-icon="mail"]:before{content:"✉"}.sj-contact-info-icon[data-icon="phone"]:before{content:"⌕";transform:rotate(-35deg)}.sj-contact-info-icon[data-icon="pin"]:before{content:"⌖"}.sj-contact-info-label{display:block;margin-bottom:4px;color:var(--sj-muted);font-size:13px;font-weight:800;letter-spacing:.08em}.sj-contact-info-value{display:block;overflow-wrap:anywhere;color:var(--sj-text);font-size:18px;font-weight:800;line-height:1.35}.sj-gallery-grid,.sj-preview-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.sj-gallery-item{margin:0;overflow:hidden;border:1px solid var(--sj-line);border-radius:var(--sj-radius);background:var(--sj-card)}.sj-gallery-item img,.sj-preview-figure img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}.sj-gallery-item figcaption{padding:12px 14px;color:var(--sj-muted);font-size:14px}.sj-preview-media{align-self:stretch}.sj-preview-gallery{height:100%}.sj-preview-figure{margin:0;overflow:hidden;border:1px solid var(--sj-line);border-radius:var(--sj-radius);background:var(--sj-card);box-shadow:var(--sj-shadow)}@media (max-width:900px){.sj-gallery-grid,.sj-preview-gallery{grid-template-columns:1fr}.sj-contact-info-list{width:min(100%,360px)}.sj-contact-info-item{grid-template-columns:44px minmax(0,1fr);gap:18px}.sj-contact-info-icon{width:44px;height:44px}}`;
  const interactionStyles = `.sj-reveal,.sj-reveal [data-reveal-item]{opacity:0;transform:translateY(28px) scale(.985);filter:blur(10px);transition-property:opacity,transform,filter,box-shadow,border-color,background-color,color;transition-duration:.75s;transition-timing-function:cubic-bezier(.22,1,.36,1);will-change:transform,opacity,filter}.sj-reveal{transition-delay:0ms}.sj-reveal [data-reveal-item]{transition-delay:calc(var(--sj-reveal-order,0)*85ms)}.sj-reveal.is-visible,.sj-reveal.is-visible [data-reveal-item],.sj-reveal [data-reveal-item].is-visible{opacity:1;transform:none;filter:none}.sj-nav,.sj-footer,.sj-section,.sj-logo-wall,.sj-card,.sj-gallery-item,.sj-browser-preview,.sj-cta,.sj-mini-card{position:relative}.sj-nav a,.sj-footer a,.sj-button,.sj-card,.sj-mini-card,.sj-gallery-item,.sj-contact-info-item,.sj-side-card,details,.sj-visual,.sj-browser-preview,.sj-logo-wall span{transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s cubic-bezier(.22,1,.36,1),border-color .35s ease,background-color .35s ease,filter .35s ease,color .35s ease}.sj-button:hover,.sj-button:focus-visible,.sj-nav-action:hover,.sj-nav-action:focus-visible{transform:translateY(-3px) scale(1.01);box-shadow:0 20px 48px rgba(6,182,212,.24);border-color:rgba(255,255,255,.24)}.sj-button:active,.sj-nav-action:active{transform:translateY(0) scale(.985)}.sj-nav nav a:hover,.sj-nav nav a:focus-visible,.sj-footer nav a:hover,.sj-footer nav a:focus-visible{color:var(--sj-text);text-shadow:0 0 18px rgba(255,255,255,.18)}.sj-brand:hover .sj-brand-mark,.sj-brand:focus-visible .sj-brand-mark{transform:rotate(-8deg) scale(1.08);filter:saturate(1.15)}.sj-card:hover,.sj-card:focus-within,.sj-mini-card:hover,.sj-mini-card:focus-within,.sj-gallery-item:hover,.sj-gallery-item:focus-within,.sj-contact-info-item:hover,.sj-contact-info-item:focus-within,.sj-side-card:hover,.sj-side-card:focus-within,details:hover,details:focus-within,.sj-visual:hover,.sj-browser-preview:hover{transform:translateY(-8px);border-color:rgba(255,255,255,.22);box-shadow:0 28px 86px rgba(0,0,0,.32),0 0 0 1px rgba(255,255,255,.06) inset}.sj-card:hover .sj-card-icon,.sj-card:hover .sj-step-number,.sj-contact-info-item:hover .sj-contact-info-icon{transform:scale(1.08) rotate(-6deg);box-shadow:0 14px 28px rgba(245,158,11,.18)}.sj-card,.sj-mini-card,.sj-gallery-item,.sj-browser-preview{overflow:hidden}.sj-card:after,.sj-mini-card:after,.sj-gallery-item:after,.sj-browser-preview:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;background:linear-gradient(180deg,rgba(255,255,255,.12),transparent 18%),radial-gradient(120% 120% at 0% 0%,color-mix(in srgb,var(--sj-accent-2) 12%,transparent),transparent 48%);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 1px color-mix(in srgb,var(--sj-accent-2) 8%,transparent);transition:opacity .32s ease,box-shadow .32s ease,filter .32s ease}.sj-card:hover:after,.sj-card:focus-within:after,.sj-mini-card:hover:after,.sj-mini-card:focus-within:after,.sj-gallery-item:hover:after,.sj-gallery-item:focus-within:after,.sj-browser-preview:hover:after{opacity:1;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 0 0 1px color-mix(in srgb,var(--sj-accent-2) 12%,transparent);filter:saturate(1.02)}.sj-gallery-item:hover img{transform:scale(1.045)}.sj-gallery-item img{transition:transform .6s cubic-bezier(.22,1,.36,1),filter .4s ease}.sj-gallery-item:hover figcaption{color:var(--sj-text)}.sj-browser-preview:hover .sj-browser-lines i{transform:translateX(8px);background:rgba(255,255,255,.12)}.sj-browser-lines i{transition:transform .45s cubic-bezier(.22,1,.36,1),background-color .35s ease}.sj-highlights li{transition:transform .35s cubic-bezier(.22,1,.36,1),border-color .35s ease,background-color .35s ease}.sj-highlights li:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.22);background:rgba(255,255,255,.12)}.sj-logo-wall span:hover{transform:translateY(-4px) scale(1.03);color:var(--sj-text);border-color:rgba(255,255,255,.22)}.sj-form input:focus,.sj-form textarea:focus,.sj-form select:focus{outline:none;border-color:rgba(6,182,212,.55);box-shadow:0 0 0 4px rgba(6,182,212,.12),0 18px 40px rgba(0,0,0,.18)}details summary{transition:color .25s ease,transform .25s ease}details:hover summary,details[open] summary{color:var(--sj-text);transform:translateX(4px)}details[open]{background:rgba(255,255,255,.1)}.sj-contact-info-item:hover .sj-contact-info-value{color:#fff6dd}.sj-cta:before{content:"";position:absolute;inset:-1px;background:linear-gradient(120deg,transparent,rgba(255,255,255,.12),transparent);transform:translateX(-120%);transition:transform .7s ease;pointer-events:none}.sj-cta{overflow:hidden}.sj-cta:hover:before{transform:translateX(120%)}.sj-brand-mark-default{display:inline-flex;align-items:center;justify-content:center;background:transparent!important;box-shadow:none!important;color:color-mix(in srgb,var(--sj-text) 42%,transparent)}.sj-brand-mark-default svg{display:block;width:20px;height:20px}@media (max-width:900px){.sj-nav{position:sticky!important;top:0;z-index:10}}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.sj-reveal,.sj-reveal [data-reveal-item],.sj-nav a,.sj-footer a,.sj-button,.sj-card,.sj-mini-card,.sj-gallery-item,.sj-contact-info-item,.sj-side-card,details,.sj-visual,.sj-browser-preview,.sj-logo-wall span,.sj-gallery-item img,.sj-browser-lines i,details summary,.sj-card:after,.sj-mini-card:after,.sj-gallery-item:after,.sj-browser-preview:after,.sj-cta:before{transition:none!important;animation:none!important;transform:none!important;filter:none!important;opacity:1!important}}`;
  return baseStyles + contentStyles + interactionStyles;
}
