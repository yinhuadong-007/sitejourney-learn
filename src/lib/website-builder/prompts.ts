import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SiteTemplateInput } from "./json-render-site";

const systemPromptPath = path.join(process.cwd(), "src/lib/website-builder/prompt_system.md");

let systemPromptPromise: Promise<string> | null = null;

export type SitePromptPayload = {
  title: string;
  description: string;
  websiteType: string;
  colorChoice: string;
  customColors: string;
  styleChoice: string;
  logoChoice: string;
  logoAssetUrl: string;
  photoChoice: string;
  photoAssetUrls: string[];
  contactChoice: string;
  contactInfo: {
    phone: string;
    email: string;
    address: string;
  };
};

export function normalizeSitePromptPayload(input: SiteTemplateInput): SitePromptPayload {
  return {
    title: input.title ?? "",
    description: input.description ?? "",
    websiteType: input.websiteType ?? "",
    colorChoice: input.colorChoice ?? "",
    customColors: input.customColors ?? "",
    styleChoice: input.styleChoice ?? "",
    logoChoice: input.logoChoice ?? "",
    logoAssetUrl: input.logoAssetUrl ?? "",
    photoChoice: input.photoChoice ?? "",
    photoAssetUrls: input.photoAssetUrls ?? [],
    contactChoice: input.contactChoice ?? "",
    contactInfo: {
      phone: input.contactInfo?.phone ?? "",
      email: input.contactInfo?.email ?? "",
      address: input.contactInfo?.address ?? "",
    },
  };
}

export async function getSiteSystemPrompt() {
  if (!systemPromptPromise) {
    systemPromptPromise = readFile(systemPromptPath, "utf8").then((content) => content.replace(/^\uFEFF/, ""));
  }

  return systemPromptPromise;
}

export function buildSiteUserPrompt(input: SiteTemplateInput) {
  const payload = normalizeSitePromptPayload(input);

  return `请根据下面输入生成网站 JSON：

${JSON.stringify(payload, null, 2)}

请严格按照 system prompt 输出 JSON，不要解释，不要 Markdown。`;
}
