import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";
import { buildFirstSiteTemplate } from "@/lib/site-template";
import { buildSiteUserPrompt } from "@/lib/website-builder/prompts";

type CreateSiteBody = {
  title?: string;
  description?: string;
  websiteType?: string;
  colorChoice?: string;
  customColors?: string;
  styleChoice?: string;
  logoChoice?: string;
  logoAsset?: {
    name?: string;
    mime?: string;
    size?: number;
    url?: string;
  };
  photoChoice?: string;
  photoAssets?: Array<{
    name?: string;
    mime?: string;
    size?: number;
    url?: string;
  }>;
  contactChoice?: string;
  contactInfo?: {
    phone?: string;
    email?: string;
    address?: string;
  };
};

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

type CreationProgress = {
  stage: string;
  progress: number;
  message: string;
};

function normalizeCreationProgress(event: { stage: string; chunks?: number; characters?: number; valid?: boolean }): CreationProgress {
  if (event.stage === "starting") return { stage: event.stage, progress: 2, message: "Preparing your website brief..." };
  if (event.stage === "stream-open") return { stage: event.stage, progress: 12, message: "Connecting to AI..." };
  if (event.stage === "stream-chunk") {
    const chunkProgress = Math.min(95, Math.round(15 + (event.chunks ?? 0) * 1.1 + (event.characters ?? 0) / 1600));
    return { stage: event.stage, progress: chunkProgress, message: "AI is writing the page structure..." };
  }
  if (event.stage === "stream-complete") return { stage: event.stage, progress: 95, message: "AI finished drafting. Saving your site..." };
  if (event.stage === "validation") return { stage: event.stage, progress: event.valid ? 96 : 95, message: event.valid ? "Validating the generated site..." : "Creation failed. Please try again." };
  if (event.stage === "saving") return { stage: event.stage, progress: 97, message: "Saving your website..." };
  if (event.stage === "done") return { stage: event.stage, progress: 100, message: "Opening your website..." };
  return { stage: event.stage, progress: 0, message: "Preparing..." };
}

async function createSiteFromBody(body: CreateSiteBody, userId: string, onProgress?: (event: CreationProgress) => void) {
  const title = asString(body.title).trim();
  const description = asString(body.description).trim();
  if (!title || !description) throw new Error("Missing site title or description");

  const templateInput = {
    title,
    description,
    websiteType: asString(body.websiteType, "simple-page"),
    colorChoice: asString(body.colorChoice, "ai-decide"),
    customColors: asString(body.customColors, ""),
    styleChoice: asString(body.styleChoice, "clean-modern"),
    logoChoice: asString(body.logoChoice, "ai-generated"),
    logoAssetUrl: asString(body.logoAsset?.url, ""),
    photoAssetUrls: Array.isArray(body.photoAssets) ? body.photoAssets.map((asset) => asString(asset?.url, "")).filter(Boolean) : [],
    photoChoice: asString(body.photoChoice, "skip"),
    contactChoice: asString(body.contactChoice, "skip"),
    contactInfo: {
      phone: asString(body.contactInfo?.phone, ""),
      email: asString(body.contactInfo?.email, ""),
      address: asString(body.contactInfo?.address, ""),
    },
  };

  console.info("[sitejourney:sites]", "create-request", {
    titleLength: templateInput.title.length,
    descriptionLength: templateInput.description.length,
    websiteType: templateInput.websiteType,
    colorChoice: templateInput.colorChoice,
    styleChoice: templateInput.styleChoice,
    logoChoice: templateInput.logoChoice,
    aiConfigured: Boolean(process.env.DEEPSEEK_API_KEY),
  });

  onProgress?.({ stage: "starting", progress: 2, message: "Preparing your website brief..." });
  const template = await buildFirstSiteTemplate(templateInput, {
    onProgress: (event) => {
      const progress = normalizeCreationProgress(event);
      onProgress?.(progress);
    },
  });

  const siteId = randomUUID();
  const prompt = buildSiteUserPrompt(templateInput);
  const snapshot = Object.fromEntries(template.files.map((file) => [file.path, file.content]));
  const logoAsset = body.logoAsset;
  const shouldSaveLogo =
    templateInput.logoChoice === "upload" &&
    logoAsset &&
    typeof logoAsset.name === "string" &&
    typeof logoAsset.mime === "string" &&
    typeof logoAsset.size === "number" &&
    typeof logoAsset.url === "string" &&
    logoAsset.url.trim().length > 0;
  const savedLogoAsset = shouldSaveLogo
    ? {
        name: String(logoAsset.name),
        mime: String(logoAsset.mime),
        size: Number(logoAsset.size),
        url: String(logoAsset.url),
        dataUrl: "",
      }
    : null;

  const savedPhotoAssets = Array.isArray(body.photoAssets)
    ? body.photoAssets
        .filter((asset) => typeof asset?.name === "string" && typeof asset?.mime === "string" && typeof asset?.size === "number" && typeof asset?.url === "string" && asset.url.trim().length > 0)
        .map((asset) => ({
          name: String(asset.name),
          mime: String(asset.mime),
          size: Number(asset.size),
          url: String(asset.url),
          dataUrl: "",
        }))
    : [];

  onProgress?.({ stage: "saving", progress: 97, message: "Saving your website..." });
  const site = await prisma.site.create({
    data: {
      id: siteId,
      title: template.title,
      prompt,
      description: template.description,
      userId,
      creditsUsed: 0,
      creditsTotal: 100,
      files: { create: template.files },
      editorMessages: {
        create: [
          {
            role: "assistant",
            content: `Created ${template.title} from the first SiteJourney template. Your setup choices are saved for editing.`,
          },
        ],
      },
      history: {
        create: [
          {
            version: 1,
            note: "Initial website generated from creation flow",
            snapshot: JSON.stringify(snapshot),
          },
        ],
      },
      integrations: {
        create: [
          { provider: "googleAnalytics", value: "" },
          { provider: "googleReviews", value: "" },
          { provider: "yelpReviews", value: "" },
        ],
      },
      tables: { create: [{ name: "users", rowsJson: "[]" }] },
      mediaAssets:
        savedLogoAsset || savedPhotoAssets.length > 0
          ? {
              create: [savedLogoAsset, ...savedPhotoAssets].filter(
                (asset): asset is { name: string; mime: string; size: number; url: string; dataUrl: string } => Boolean(asset),
              ),
            }
          : undefined,
    },
    select: { id: true, title: true, description: true },
  });

  console.info("[sitejourney:sites]", "created", {
    siteId: site.id,
    titleLength: site.title.length,
    fileCount: template.files.length,
  });

  onProgress?.({ stage: "done", progress: 100, message: "Opening your website..." });
  return site;
}

export async function POST(request: Request) {
  const streamRequested = request.headers.get("x-sitejourney-stream") === "1";

  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await readJsonBody<CreateSiteBody>(request);
    if (!body) return NextResponse.json({ error: "Missing request body" }, { status: 400 });

    if (!streamRequested) {
      const site = await createSiteFromBody(body, user.id);
      return NextResponse.json({ site }, { status: 201 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        void (async () => {
          const write = (payload: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
          try {
            write({ type: "status", progress: 1, message: "Preparing your website..." });
            const site = await createSiteFromBody(body, user.id, (progress) => {
              write({ type: "status", ...progress });
            });
            write({ type: "done", site });
          } catch (error) {
            const message = error instanceof Error && error.message ? error.message : "Creation failed. Please try again.";
            write({ type: "error", message });
          } finally {
            controller.close();
          }
        })();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "Creation failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
