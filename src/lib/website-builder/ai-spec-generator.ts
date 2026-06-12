import OpenAI from "openai";
import type { NextAppSpec } from "@json-render/next";
import type { ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions";
import type { SiteTemplateInput } from "./json-render-site";

type AiSpecProvider = {
  id: "deepseek";
  baseURL: string;
  apiKeyEnv: string;
  model: string;
};

const defaultProvider: AiSpecProvider = {
  id: "deepseek",
  baseURL: "https://api.deepseek.com",
  apiKeyEnv: "DEEPSEEK_API_KEY",
  model: "deepseek-v4-flash",
};

export const DEFAULT_AI_SPEC_MODEL = defaultProvider.model;

const logPrefix = "[sitejourney:ai-spec]";
const requiredRoutes = ["/", "/services", "/process", "/contact"] as const;
const allowedElementTypes = new Set(["SiteShell", "NavBar", "Slot", "Footer", "Page", "Hero", "FeatureGrid"]);

let client: OpenAI | null = null;
let clientKey: string | null = null;
let clientProviderId: string | null = null;

function log(event: string, details: Record<string, unknown> = {}) {
  console.info(logPrefix, event, details);
}

function getClient(provider: AiSpecProvider) {
  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) return null;

  if (!client || clientKey !== apiKey || clientProviderId !== provider.id) {
    client = new OpenAI({ apiKey, baseURL: provider.baseURL });
    clientKey = apiKey;
    clientProviderId = provider.id;
  }

  return client;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function buildPrompt(input: SiteTemplateInput, fallbackSpec: NextAppSpec) {
  return [
    "You generate SiteJourney website-builder specs.",
    "Return JSON only. Do not wrap it in Markdown. Do not add explanations.",
    "The JSON shape must be { \"spec\": NextAppSpec }.",
    "Use only these element types: SiteShell, NavBar, Slot, Footer, Page, Hero, FeatureGrid.",
    "Routes must be exactly /, /services, /process, /contact.",
    "Each route must use layout \"main\" and include a page Spec with Page, Hero, and FeatureGrid elements.",
    "The main layout must include one Slot element.",
    "Keep props plain JSON. Do not include functions, imports, JSX, markdown, or external assets.",
    "Make the copy specific to the user's business input while preserving these website-builder constraints.",
    "",
    `User input: ${JSON.stringify(input)}`,
    "",
    `Fallback spec example and constraint reference: ${JSON.stringify(fallbackSpec)}`,
  ].join("\n");
}

function extractJson(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;

  try {
    return JSON.parse(candidate) as unknown;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start < 0 || end <= start) return null;

    try {
      return JSON.parse(candidate.slice(start, end + 1)) as unknown;
    } catch {
      return null;
    }
  }
}

function validateSpec(value: unknown): NextAppSpec | null {
  const root = asRecord(value);
  const spec = asRecord(root?.spec) ?? root;
  const routes = asRecord(spec?.routes);
  const layouts = asRecord(spec?.layouts);
  const mainLayout = asRecord(layouts?.main);
  const mainElements = asRecord(mainLayout?.elements);

  if (!routes || !layouts || !mainLayout || !mainElements) return null;
  if (!Object.values(mainElements).some((element) => asRecord(element)?.type === "Slot")) return null;

  for (const route of requiredRoutes) {
    const routeSpec = asRecord(routes[route]);
    const page = asRecord(routeSpec?.page);
    const elements = asRecord(page?.elements);
    if (!routeSpec || !page || !elements) return null;
    if (routeSpec.layout !== "main") return null;
    if (typeof page.root !== "string" || !elements[page.root]) return null;

    const elementTypes = Object.values(elements).map((element) => asRecord(element)?.type);
    if (!elementTypes.includes("Page") || !elementTypes.includes("Hero") || !elementTypes.includes("FeatureGrid")) return null;
  }

  const allElementTypes = [
    ...Object.values(mainElements),
    ...Object.values(routes).flatMap((routeSpec) => Object.values(asRecord(asRecord(routeSpec)?.page)?.elements ?? {})),
  ].map((element) => asRecord(element)?.type);

  if (allElementTypes.some((type) => typeof type !== "string" || !allowedElementTypes.has(type))) return null;

  return spec as unknown as NextAppSpec;
}

function createDeepSeekRequest(input: SiteTemplateInput, fallbackSpec: NextAppSpec, provider: AiSpecProvider) {
  return {
    model: provider.model,
    messages: [
      { role: "system", content: "You are a precise website spec generator. Return valid JSON only." },
      { role: "user", content: buildPrompt(input, fallbackSpec) },
    ],
    thinking: { type: "enabled" },
    reasoning_effort: "high",
    stream: true,
  } as ChatCompletionCreateParamsStreaming & {
    thinking: { type: "enabled" };
    reasoning_effort: "high";
  };
}

export async function generateAiSiteSpec(input: SiteTemplateInput, fallbackSpec: NextAppSpec) {
  const provider = defaultProvider;
  const openai = getClient(provider);
  log("start", {
    configured: Boolean(openai),
    provider: provider.id,
    model: provider.model,
    titleLength: input.title.length,
    descriptionLength: input.description.length,
    websiteType: input.websiteType,
    styleChoice: input.styleChoice,
  });

  if (!openai) {
    log("skip", { reason: "missing-api-key", provider: provider.id, apiKeyEnv: provider.apiKeyEnv });
    return null;
  }

  try {
    log("request", { provider: provider.id, model: provider.model, stream: true });
    const stream = await openai.chat.completions.create(createDeepSeekRequest(input, fallbackSpec, provider));
    log("stream-open", { provider: provider.id });

    let content = "";
    let chunkCount = 0;
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (!delta) continue;

      chunkCount += 1;
      content += delta;
      if (chunkCount === 1 || chunkCount % 20 === 0) {
        log("stream-chunk", {
          provider: provider.id,
          chunks: chunkCount,
          deltaCharacters: delta.length,
          totalCharacters: content.length,
        });
      }
    }

    log("stream-complete", { provider: provider.id, chunks: chunkCount, characters: content.length });
    const parsed = extractJson(content);
    const spec = validateSpec(parsed);
    log("validation", { provider: provider.id, valid: Boolean(spec) });
    return spec;
  } catch (error) {
    log("error", { provider: provider.id, message: error instanceof Error ? error.message : "Unknown AI generation error" });
    return null;
  }
}
