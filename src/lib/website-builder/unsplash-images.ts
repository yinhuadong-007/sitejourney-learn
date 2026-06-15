import OpenAI from "openai";
import { DEFAULT_AI_SPEC_MODEL } from "./ai-spec-generator";
import type { SiteTemplateInput } from "./json-render-site";

export type UnsplashUsage = "background" | "hero" | "preview" | "gallery";

export type UnsplashImageAsset = {
  url: string;
  alt: string;
  usage: UnsplashUsage;
};

export type UnsplashImagePlan = {
  themes: string[];
  photos: UnsplashImageAsset[];
  backgroundImage: UnsplashImageAsset | null;
  heroImage: UnsplashImageAsset | null;
  previewImage: UnsplashImageAsset | null;
  galleryImages: UnsplashImageAsset[];
};

type ImageCandidate = {
  url: string;
  alt: string;
};

const provider = {
  baseURL: "https://api.deepseek.com",
  apiKeyEnv: "DEEPSEEK_API_KEY",
  model: DEFAULT_AI_SPEC_MODEL,
};

const IMAGE_LIBRARY: Record<string, ImageCandidate[]> = {
  workspace: [
    {
      url: "https://images.unsplash.com/photo-1664575197229-3bbebc281874?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A person working on a laptop in a calm office workspace",
    },
    {
      url: "https://images.unsplash.com/photo-1758630737900-a28682c5aa69?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A bright modern office interior with desks and chairs",
    },
    {
      url: "https://images.unsplash.com/photo-1758691462651-611d730c5272?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A modern home office with a computer and plant",
    },
    {
      url: "https://images.unsplash.com/photo-1758873268745-dd2cf0d677b5?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A team collaborating around a shared computer in an office",
    },
  ],
  collaboration: [
    {
      url: "https://images.unsplash.com/photo-1758873268745-dd2cf0d677b5?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A team collaborating around a shared computer in an office",
    },
    {
      url: "https://images.unsplash.com/photo-1758691737003-2edd1be8b891?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "Two colleagues collaborating around a laptop in a modern office",
    },
  ],
  creative: [
    {
      url: "https://images.unsplash.com/photo-1758691462651-611d730c5272?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A modern home office setup with a computer and plant",
    },
    {
      url: "https://images.unsplash.com/photo-1758630737900-a28682c5aa69?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "An airy creative studio with desks and natural light",
    },
  ],
  medical: [
    {
      url: "https://images.unsplash.com/photo-1758691737003-2edd1be8b891?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A healthcare professional consulting at a desk",
    },
    {
      url: "https://images.unsplash.com/photo-1758691462651-611d730c5272?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A clean work area that suits wellness and service brands",
    },
  ],
  interior: [
    {
      url: "https://images.unsplash.com/photo-1758630737900-a28682c5aa69?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A modern office interior with glass walls and desks",
    },
    {
      url: "https://images.unsplash.com/photo-1664575197229-3bbebc281874?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A tidy home office with a laptop and warm lighting",
    },
  ],
  default: [
    {
      url: "https://images.unsplash.com/photo-1664575197229-3bbebc281874?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A clean laptop workspace with a business focus",
    },
    {
      url: "https://images.unsplash.com/photo-1758630737900-a28682c5aa69?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A bright modern office interior",
    },
    {
      url: "https://images.unsplash.com/photo-1758691737003-2edd1be8b891?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "Two colleagues collaborating around a laptop in a modern office",
    },
    {
      url: "https://images.unsplash.com/photo-1758873268745-dd2cf0d677b5?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=60&w=3000",
      alt: "A collaborative team session in an office",
    },
  ],
};

function normalize(value: string | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function asImageAsset(candidate: ImageCandidate, usage: UnsplashUsage): UnsplashImageAsset {
  return {
    url: candidate.url,
    alt: candidate.alt,
    usage,
  };
}

function extractThemes(input: Pick<SiteTemplateInput, "title" | "description" | "websiteType" | "styleChoice" | "customColors">) {
  const text = [input.title, input.description, input.websiteType, input.styleChoice, input.customColors].join(" ").toLowerCase();
  const themes = new Set<string>();

  if (/(ai|saas|software|tool|dashboard|analytics|automation|developer|app|startup)/.test(text)) {
    themes.add("workspace");
  }

  if (/(team|collaborat|meeting|agency|consult|business|office|project|people|workshop)/.test(text)) {
    themes.add("collaboration");
  }

  if (/(creative|design|brand|studio|portfolio|photo|graphic|marketing|content)/.test(text)) {
    themes.add("creative");
  }

  if (/(health|medical|clinic|doctor|wellness|fitness|care|therapy)/.test(text)) {
    themes.add("medical");
  }

  if (/(home|interior|workspace|clean|modern|elegant|refined|service|local|remote)/.test(text)) {
    themes.add("interior");
  }

  if (!themes.size) themes.add("default");
  return [...themes];
}

async function classifyThemesWithAi(input: Pick<SiteTemplateInput, "title" | "description" | "websiteType" | "styleChoice" | "customColors">) {
  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) return null;

  const openai = new OpenAI({ apiKey, baseURL: provider.baseURL });

  try {
    const response = await openai.chat.completions.create({
      model: provider.model,
      messages: [
        {
          role: "system",
          content:
            "You classify website copy into a small set of Unsplash image themes. Return JSON only with a 'themes' array of 1 to 4 values from: workspace, collaboration, creative, medical, interior, default.",
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              title: input.title,
              description: input.description,
              websiteType: input.websiteType,
              styleChoice: input.styleChoice,
              customColors: input.customColors ?? "",
            },
            null,
            2,
          ),
        },
      ],
      response_format: { type: "json_object" },
      stream: false,
    });

    const raw = response.choices[0]?.message?.content ?? "";
    const parsed = JSON.parse(raw) as { themes?: unknown };
    const themes = Array.isArray(parsed.themes)
      ? parsed.themes.map((theme) => normalize(typeof theme === "string" ? theme : "")).filter((theme): theme is string => Boolean(theme) && theme in IMAGE_LIBRARY)
      : [];

    return themes.length ? themes : null;
  } catch {
    return null;
  }
}

function resolvePool(themes: string[]) {
  const ordered = themes.length ? themes : ["default"];
  const pool: ImageCandidate[] = [];

  for (const theme of ordered) {
    const candidates = IMAGE_LIBRARY[theme] ?? IMAGE_LIBRARY.default;
    for (const candidate of candidates) {
      if (!pool.some((item) => item.url === candidate.url)) {
        pool.push(candidate);
      }
    }
  }

  if (!pool.length) {
    pool.push(...IMAGE_LIBRARY.default);
  }

  return pool;
}

function buildPlanFromThemes(themes: string[], photoAssetUrls: string[] = []) {
  const pool = resolvePool(themes);
  const used = new Set<string>();
  const plan: UnsplashImagePlan = {
    themes,
    photos: [],
    backgroundImage: null,
    heroImage: null,
    previewImage: null,
    galleryImages: [],
  };

  const take = (usage: UnsplashUsage, preferredIndex = 0) => {
    const candidate = pool.find((item, index) => index >= preferredIndex && !used.has(item.url)) ?? pool.find((item) => !used.has(item.url));
    if (!candidate) return null;
    used.add(candidate.url);
    const asset = asImageAsset(candidate, usage);
    plan.photos.push(asset);
    return asset;
  };

  const userPhotos = photoAssetUrls.map((url, index) => ({
    url,
    alt: index === 0 ? "User supplied hero image" : `User supplied image ${index + 1}`,
  }));

  for (const photo of userPhotos) {
    plan.photos.push(asImageAsset(photo, plan.photos.length === 0 ? "hero" : "gallery"));
  }

  plan.backgroundImage = take("background") ?? null;
  plan.heroImage = plan.photos.find((asset) => asset.usage === "hero") ?? take("hero");

  const previewSource = plan.photos.find((asset) => asset.usage === "gallery") ?? take("preview");
  plan.previewImage = previewSource ?? plan.heroImage;

  const galleryNeeded = Math.max(2, photoAssetUrls.length > 0 ? photoAssetUrls.length : 3);
  while (plan.galleryImages.length < galleryNeeded) {
    const asset = take("gallery");
    if (!asset) break;
    plan.galleryImages.push(asset);
  }

  if (!plan.heroImage) {
    plan.heroImage = plan.galleryImages[0] ?? plan.previewImage ?? plan.backgroundImage;
  }

  if (!plan.previewImage) {
    plan.previewImage = plan.galleryImages[1] ?? plan.heroImage ?? plan.backgroundImage;
  }

  if (!plan.backgroundImage) {
    plan.backgroundImage = plan.heroImage ?? plan.previewImage ?? plan.galleryImages[0] ?? null;
  }

  if (!plan.galleryImages.length && plan.heroImage) {
    plan.galleryImages.push(plan.heroImage);
  }

  return plan;
}

export async function resolveUnsplashImagePlan(input: Pick<SiteTemplateInput, "title" | "description" | "websiteType" | "styleChoice" | "customColors" | "photoAssetUrls">) {
  const themes = (await classifyThemesWithAi(input)) ?? extractThemes(input);
  return buildPlanFromThemes(themes, input.photoAssetUrls ?? []);
}

export function resolveUnsplashImagePlanSync(input: Pick<SiteTemplateInput, "title" | "description" | "websiteType" | "styleChoice" | "customColors" | "photoAssetUrls">) {
  return buildPlanFromThemes(extractThemes(input), input.photoAssetUrls ?? []);
}

export function toSpecPhotoAssets(plan: UnsplashImagePlan) {
  return plan.photos.map((photo) => ({
    url: photo.url,
    alt: photo.alt,
    usage: photo.usage,
  }));
}
