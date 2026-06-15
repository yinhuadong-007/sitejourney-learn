import type { NextAppSpec } from "@json-render/next";
import type { SiteTemplateInput } from "./json-render-site";

type ThemeName = "light" | "dark";

type AccentPalette = {
  accent: string;
  accent2: string;
  accent3: string;
};

export type SiteThemeTokens = {
  theme: ThemeName;
  accent: string;
  accent2: string;
  accent3: string;
  backgroundStyle: "clean" | "soft-grid" | "gradient-mesh" | "dark-gradient";
  surfaceStyle: "flat" | "soft-card" | "glass";
  radius: string;
  shadow: "soft" | "strong" | "subtle";
  pageBackground: "light" | "dark-gradient";
  componentVariants: {
    nav: "simple" | "glass-sticky" | "centered";
    hero: "split-visual" | "centered-gradient" | "left-aligned";
    features: "cards" | "simple";
    cta: "gradient-panel" | "simple-panel";
  };
};

type MutableRecord = Record<string, unknown>;

const namedPalettes: Record<string, AccentPalette> = {
  violet: { accent: "#8b5cf6", accent2: "#06b6d4", accent3: "#f59e0b" },
  blue: { accent: "#2563eb", accent2: "#0ea5e9", accent3: "#22c55e" },
  emerald: { accent: "#10b981", accent2: "#14b8a6", accent3: "#22c55e" },
  rose: { accent: "#f43f5e", accent2: "#fb7185", accent3: "#f59e0b" },
  orange: { accent: "#f97316", accent2: "#f59e0b", accent3: "#84cc16" },
  slate: { accent: "#475569", accent2: "#64748b", accent3: "#94a3b8" },
  yellow: { accent: "#eab308", accent2: "#f59e0b", accent3: "#f97316" },
};

function asRecord(value: unknown): MutableRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as MutableRecord) : null;
}

function normalizeText(value: string | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function pickPaletteKey(input: Pick<SiteTemplateInput, "websiteType" | "styleChoice" | "customColors">) {
  const colorHint = normalizeText(input.customColors);
  if (colorHint) {
    for (const key of Object.keys(namedPalettes)) {
      if (colorHint.includes(key)) return key;
    }
  }

  const websiteType = normalizeText(input.websiteType);
  const styleChoice = normalizeText(input.styleChoice);

  if (styleChoice.includes("elegant")) return "rose";
  if (styleChoice.includes("strong")) return "violet";
  if (styleChoice.includes("clean")) return "blue";

  if (websiteType.includes("pet") || websiteType.includes("餐") || websiteType.includes("lifestyle")) return "orange";
  if (websiteType.includes("health") || websiteType.includes("education") || websiteType.includes("local")) return "emerald";
  if (websiteType.includes("design") || websiteType.includes("photo") || websiteType.includes("brand")) return "rose";
  if (websiteType.includes("consult") || websiteType.includes("legal") || websiteType.includes("finance")) return "slate";
  if (websiteType.includes("ai") || websiteType.includes("saas") || websiteType.includes("tool")) {
    return "blue";
  }
  return "violet";
}

function clamp(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function parseHexColor(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^#?([0-9a-f]{6})$/i);
  if (!match) return null;

  const hex = match[1];
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function toHex(value: { r: number; g: number; b: number }) {
  return `#${[value.r, value.g, value.b].map((channel) => clamp(channel).toString(16).padStart(2, "0")).join("")}`;
}

function mixHex(baseHex: string, targetHex: string, amount: number) {
  const base = parseHexColor(baseHex);
  const target = parseHexColor(targetHex);
  if (!base || !target) return baseHex;
  return toHex({
    r: base.r + (target.r - base.r) * amount,
    g: base.g + (target.g - base.g) * amount,
    b: base.b + (target.b - base.b) * amount,
  });
}

function resolveAccentPalette(input: Pick<SiteTemplateInput, "websiteType" | "styleChoice" | "customColors">): AccentPalette {
  const custom = (input.customColors ?? "").trim();
  if (custom) {
    const hex = parseHexColor(custom);
    if (hex) {
      const accent = toHex(hex);
      return {
        accent,
        accent2: mixHex(accent, "#ffffff", 0.18),
        accent3: mixHex(accent, "#0f172a", 0.18),
      };
    }

    const palette = namedPalettes[pickPaletteKey(input)];
    if (palette) return palette;
  }

  return namedPalettes[pickPaletteKey(input)];
}

export function resolveSiteThemeTokens(input: Pick<SiteTemplateInput, "websiteType" | "styleChoice" | "customColors">): SiteThemeTokens {
  const styleChoice = normalizeText(input.styleChoice);
  const palette = resolveAccentPalette(input);

  if (styleChoice.includes("clean")) {
    return {
      theme: "light",
      accent: palette.accent,
      accent2: palette.accent2,
      accent3: palette.accent3,
      backgroundStyle: "soft-grid",
      surfaceStyle: "soft-card",
      radius: "10px",
      shadow: "soft",
      pageBackground: "light",
      componentVariants: {
        nav: "simple",
        hero: "split-visual",
        features: "cards",
        cta: "simple-panel",
      },
    };
  }

  if (styleChoice.includes("elegant")) {
    return {
      theme: "light",
      accent: palette.accent,
      accent2: palette.accent2,
      accent3: palette.accent3,
      backgroundStyle: "clean",
      surfaceStyle: "flat",
      radius: "6px",
      shadow: "subtle",
      pageBackground: "light",
      componentVariants: {
        nav: "centered",
        hero: "left-aligned",
        features: "simple",
        cta: "simple-panel",
      },
    };
  }

  return {
    theme: "dark",
    accent: palette.accent,
    accent2: palette.accent2,
    accent3: palette.accent3,
    backgroundStyle: "gradient-mesh",
    surfaceStyle: "glass",
    radius: "8px",
    shadow: "strong",
    pageBackground: "dark-gradient",
    componentVariants: {
      nav: "glass-sticky",
      hero: "centered-gradient",
      features: "cards",
      cta: "gradient-panel",
    },
  };
}

export function applyThemeTokensToSpec(spec: NextAppSpec, input: Pick<SiteTemplateInput, "websiteType" | "styleChoice" | "customColors">) {
  const tokens = resolveSiteThemeTokens(input);
  const mainLayout = asRecord(spec.layouts?.main);
  const mainElements = asRecord(mainLayout?.elements);

  if (mainElements) {
    const siteShellKey = Object.keys(mainElements).find((key) => asRecord(mainElements[key])?.type === "SiteShell");
    const navKey = Object.keys(mainElements).find((key) => asRecord(mainElements[key])?.type === "NavBar");

    if (siteShellKey) {
      const siteShell = asRecord(mainElements[siteShellKey]);
      const props = asRecord(siteShell?.props) ?? {};
      props.theme = tokens.theme;
      props.accent = tokens.accent;
      props.accent2 = tokens.accent2;
      props.accent3 = tokens.accent3;
      props.backgroundStyle = tokens.backgroundStyle;
      props.surfaceStyle = tokens.surfaceStyle;
      props.radius = tokens.radius;
      props.shadow = tokens.shadow;
      siteShell!.props = props;
    }

    if (navKey) {
      const nav = asRecord(mainElements[navKey]);
      const props = asRecord(nav?.props) ?? {};
      props.variant = tokens.componentVariants.nav;
      nav!.props = props;
    }
  }

  for (const routeValue of Object.values(spec.routes ?? {})) {
    const route = asRecord(routeValue);
    const page = asRecord(route?.page);
    const pageState = asRecord(page?.state) ?? {};
    pageState.theme = tokens.theme;
    pageState.accent = tokens.accent;
    pageState.accent2 = tokens.accent2;
    pageState.accent3 = tokens.accent3;
    page!.state = pageState;

    const elements = asRecord(page?.elements);
    if (!elements) continue;

    const rootKey = typeof page?.root === "string" ? page.root : "";
    const rootElement = rootKey ? asRecord(elements[rootKey]) : null;
    if (rootElement?.type === "PageStack") {
      const props = asRecord(rootElement.props) ?? {};
      props.background = tokens.pageBackground;
      rootElement.props = props;
    }

    for (const key of Object.keys(elements)) {
      const element = asRecord(elements[key]);
      const props = asRecord(element?.props) ?? {};

      if (element?.type === "Hero") props.variant = tokens.componentVariants.hero;
      if (element?.type === "CTA") props.variant = tokens.componentVariants.cta;
      if (element?.type === "Features" || element?.type === "FeatureGrid") props.variant = tokens.componentVariants.features;
      if (element?.type === "BentoGrid" && tokens.componentVariants.features !== "cards") {
        element.type = "FeatureGrid";
        props.columns = 3;
        props.variant = tokens.componentVariants.features;
      }

      element!.props = props;
    }
  }

  return spec;
}
