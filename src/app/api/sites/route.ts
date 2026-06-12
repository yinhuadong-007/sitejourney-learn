import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";
import { buildFirstSiteTemplate } from "@/lib/site-template";

type CreateSiteBody = {
  title?: string;
  description?: string;
  websiteType?: string;
  colorChoice?: string;
  styleChoice?: string;
  logoChoice?: string;
  logoAsset?: {
    name?: string;
    mime?: string;
    size?: number;
    dataUrl?: string;
  };
};

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await readJsonBody<CreateSiteBody>(request);
  if (!body) return NextResponse.json({ error: "Missing request body" }, { status: 400 });

  const title = asString(body.title).trim();
  const description = asString(body.description).trim();
  if (!title || !description) return NextResponse.json({ error: "Missing site title or description" }, { status: 400 });

  const templateInput = {
    title,
    description,
    websiteType: asString(body.websiteType, "simple-page"),
    colorChoice: asString(body.colorChoice, "ai-decide"),
    styleChoice: asString(body.styleChoice, "clean-modern"),
    logoChoice: asString(body.logoChoice, "ai-generated"),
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

  const template = await buildFirstSiteTemplate(templateInput);
  const siteId = randomUUID();
  const prompt = JSON.stringify(templateInput);
  const snapshot = Object.fromEntries(template.files.map((file) => [file.path, file.content]));
  const logoAsset = body.logoAsset;
  const shouldSaveLogo =
    templateInput.logoChoice === "upload" &&
    logoAsset &&
    typeof logoAsset.name === "string" &&
    typeof logoAsset.mime === "string" &&
    typeof logoAsset.size === "number" &&
    typeof logoAsset.dataUrl === "string";
  const savedLogoAsset = shouldSaveLogo
    ? {
        name: String(logoAsset.name),
        mime: String(logoAsset.mime),
        size: Number(logoAsset.size),
        dataUrl: String(logoAsset.dataUrl),
      }
    : null;

  const site = await prisma.site.create({
    data: {
      id: siteId,
      title: template.title,
      prompt,
      description: template.description,
      userId: user.id,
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
      mediaAssets: savedLogoAsset
        ? {
            create: [
              savedLogoAsset,
            ],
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

  return NextResponse.json({ site }, { status: 201 });
}
