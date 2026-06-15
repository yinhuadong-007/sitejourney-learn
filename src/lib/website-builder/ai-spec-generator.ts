import OpenAI from "openai";
import type { NextAppSpec } from "@json-render/next";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";
import type { SiteTemplateInput } from "./json-render-site";
import { buildSiteUserPrompt, getSiteSystemPrompt } from "./prompts";

type AiSpecProvider = {
  id: "deepseek";
  baseURL: string;
  apiKeyEnv: string;
  model: string;
};

export type AiGenerationProgressEvent =
  | { stage: "starting" }
  | { stage: "stream-open" }
  | { stage: "stream-chunk"; chunks: number; characters: number }
  | { stage: "stream-complete"; chunks: number; characters: number }
  | { stage: "validation"; valid: boolean };

const defaultProvider: AiSpecProvider = {
  id: "deepseek",
  baseURL: "https://api.deepseek.com",
  apiKeyEnv: "DEEPSEEK_API_KEY",
  model: "deepseek-v4-flash",
};

export const DEFAULT_AI_SPEC_MODEL = defaultProvider.model;

const logPrefix = "[sitejourney:ai-spec]";
const allowedElementTypes = new Set([
  "SiteShell",
  "NavBar",
  "Slot",
  "Footer",
  "Page",
  "PageStack",
  "Hero",
  "LogoWall",
  "Features",
  "FeatureGrid",
  "BentoGrid",
  "Steps",
  "ProductPreview",
  "Testimonials",
  "CTA",
  "ContactForm",
  "ContactInfo",
  "FAQ",
  "Gallery",
]);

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

async function repairJsonContent(openai: OpenAI, provider: AiSpecProvider, content: string) {
  const response = await openai.chat.completions.create({
    model: provider.model,
    messages: [
      {
        role: "system",
        content:
          "You fix malformed JSON returned by another model. Return valid JSON only. Do not add Markdown, explanations, or code fences.",
      },
      {
        role: "user",
        content: [
          "The following content is intended to be a JSON object for a website spec.",
          "Repair its syntax only. Preserve the original meaning and structure as much as possible.",
          "Return valid JSON only.",
          "",
          content,
        ].join("\n"),
      },
    ],
    stream: false,
  });

  return response.choices[0]?.message?.content ?? "";
}

function validateSpec(value: unknown): NextAppSpec | null {
  const root = asRecord(value);
  const spec = asRecord(root?.spec) ?? root;
  const routes = asRecord(spec?.routes);
  const layouts = asRecord(spec?.layouts);
  const mainLayout = asRecord(layouts?.main);
  const mainElements = asRecord(mainLayout?.elements);

  if (!routes || !layouts || !mainLayout || !mainElements) return null;
  if (!asRecord(routes["/"])) return null;
  if (!Object.values(mainElements).some((element) => asRecord(element)?.type === "Slot")) return null;

  for (const routeSpecValue of Object.values(routes)) {
    const routeSpec = asRecord(routeSpecValue);
    const page = asRecord(routeSpec?.page);
    const elements = asRecord(page?.elements);
    if (!routeSpec || !page || !elements) return null;
    if (routeSpec.layout && !asRecord(layouts[routeSpec.layout as string])) return null;
    if (typeof page.root !== "string" || !elements[page.root]) return null;
  }

  const allElementTypes = [
    ...Object.values(mainElements),
    ...Object.values(routes).flatMap((routeSpec) => Object.values(asRecord(asRecord(routeSpec)?.page)?.elements ?? {})),
  ].map((element) => asRecord(element)?.type);

  if (allElementTypes.some((type) => typeof type !== "string" || !allowedElementTypes.has(type))) return null;

  return spec as unknown as NextAppSpec;
}

async function createDeepSeekRequest(input: SiteTemplateInput, provider: AiSpecProvider) {
  const systemPrompt = await getSiteSystemPrompt();
  const userPrompt = buildSiteUserPrompt(input);
  console.info(logPrefix, "user-prompt-preview", userPrompt.slice(0, 500));
  return {
    model: provider.model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    thinking: { type: "enabled" },
    reasoning_effort: "high",
    response_format: { type: "json_object" },
    max_tokens: 12000,
    stream: false,
  } as ChatCompletionCreateParamsNonStreaming & {
    thinking: { type: "enabled" };
    reasoning_effort: "high";
    response_format: { type: "json_object" };
    max_tokens: number;
  };
}

export async function generateAiSiteSpec(
  input: SiteTemplateInput,
  fallbackSpec: NextAppSpec,
  onProgress?: (event: AiGenerationProgressEvent) => void,
) {
  // const spec = {
  //   "metadata": {
  //     "title": {
  //       "default": "毛孩子小屋",
  //       "template": "%s | 毛孩子小屋"
  //     },
  //     "description": "你家毛孩子的第二个家。专注于猫咪、狗狗和小型宠物的安全、舒适、专业服务。"
  //   },
  //   "assets": {
  //     "logo": {
  //       "url": "/api/resources/home-builder/edb47f4136b38de09e9738f159a304f1a1d9ddfb-png-922w-1346h-9cb9124f-88cb-4e51-94ea-c112968972b5.webp",
  //       "alt": "毛孩子小屋 logo"
  //     },
  //     "photos": [
  //       {
  //         "url": "/api/resources/home-builder/comfyui-00001-pvgta-1770282804-1-7f19f5d9-0222-4919-a340-d96b3606b594.png",
  //         "alt": "宠物美容护理展示",
  //         "usage": "hero"
  //       },
  //       {
  //         "url": "/api/resources/home-builder/qq20260206-145945-41d1e817-9600-458b-ac91-661d72a8d140.png",
  //         "alt": "宠物寄养环境",
  //         "usage": "gallery"
  //       }
  //     ]
  //   },
  //   "layouts": {
  //     "main": {
  //       "root": "site-shell",
  //       "elements": {
  //         "site-shell": {
  //           "type": "SiteShell",
  //           "props": {
  //             "title": "毛孩子小屋",
  //             "theme": "dark",
  //             "accent": "yellow",
  //             "backgroundStyle": "dark-gradient",
  //             "surfaceStyle": "glass"
  //           },
  //           "children": ["site-nav", "slot", "site-footer"]
  //         },
  //         "site-nav": {
  //           "type": "NavBar",
  //           "props": {
  //             "brand": "毛孩子小屋",
  //             "logoUrl": "/api/resources/home-builder/edb47f4136b38de09e9738f159a304f1a1d9ddfb-png-922w-1346h-9cb9124f-88cb-4e51-94ea-c112968972b5.webp",
  //             "logoAlt": "毛孩子小屋 logo",
  //             "variant": "glass-sticky",
  //             "links": [
  //               { "label": "首页", "href": "/" },
  //               { "label": "关于我们", "href": "/about" },
  //               { "label": "服务", "href": "/services" },
  //               { "label": "联系", "href": "/contact" }
  //             ],
  //             "primaryAction": { "label": "预约体验", "href": "/contact" }
  //           },
  //           "children": []
  //         },
  //         "slot": {
  //           "type": "Slot",
  //           "props": {},
  //           "children": []
  //         },
  //         "site-footer": {
  //           "type": "Footer",
  //           "props": {
  //             "brand": "毛孩子小屋",
  //             "logoUrl": "/api/resources/home-builder/edb47f4136b38de09e9738f159a304f1a1d9ddfb-png-922w-1346h-9cb9124f-88cb-4e51-94ea-c112968972b5.webp",
  //             "text": "用心陪伴每一只毛孩子，提供安全、舒适、专业的宠物服务。",
  //             "copyright": "© 2025 毛孩子小屋",
  //             "links": [
  //               { "label": "首页", "href": "/" },
  //               { "label": "关于我们", "href": "/about" },
  //               { "label": "服务", "href": "/services" },
  //               { "label": "联系", "href": "/contact" }
  //             ],
  //             "contactInfo": {
  //               "phone": "15355267894",
  //               "email": "123456789@qq.com",
  //               "address": "中国上海市嘉定区南翔镇"
  //             },
  //             "variant": "columns"
  //           },
  //           "children": []
  //         }
  //       }
  //     }
  //   },
  //   "routes": {
  //     "/": {
  //       "layout": "main",
  //       "metadata": {
  //         "title": "毛孩子小屋 - 宠物服务专家",
  //         "description": "你家毛孩子的第二个家。提供宠物美容、寄养、用品等一站式服务。"
  //       },
  //       "page": {
  //         "root": "landing-page",
  //         "state": {},
  //         "elements": {
  //           "landing-page": {
  //             "type": "PageStack",
  //             "props": { "spacing": "normal", "maxWidth": "container", "background": "default" },
  //             "children": ["hero", "features", "steps", "cta"]
  //           },
  //           "hero": {
  //             "type": "Hero",
  //             "props": {
  //               "variant": "centered-gradient",
  //               "badge": "上海本地宠物服务",
  //               "headline": "让毛孩子的每一天都快乐健康",
  //               "description": "专业美容、安心寄养、精选用品——我们用细心和经验，给您的宠物家一般的温暖。",
  //               "primaryCta": { "label": "预约服务", "href": "/contact" },
  //               "secondaryCta": { "label": "了解服务", "href": "/services" },
  //               "highlights": ["专业美容护理", "安全寄养环境", "正品宠物用品"],
  //               "visual": {
  //                 "type": "image",
  //                 "src": "/api/resources/home-builder/comfyui-00001-pvgta-1770282804-1-7f19f5d9-0222-4919-a340-d96b3606b594.png",
  //                 "alt": "宠物美容示例",
  //                 "title": null,
  //                 "subtitle": null,
  //                 "style": "rounded-photo"
  //               }
  //             },
  //             "children": []
  //           },
  //           "features": {
  //             "type": "Features",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "我们的服务",
  //               "headline": "一站式宠物关怀",
  //               "description": "从日常护理到寄养照顾，我们为您的毛孩子提供全方位服务。",
  //               "columns": 3,
  //               "variant": "icon-cards",
  //               "items": [
  //                 { "title": "宠物美容", "description": "洗澡、剪毛、指甲修剪、耳部清洁，让宠物清爽漂亮。", "icon": null },
  //                 { "title": "安心寄养", "description": "24小时看护，独立空间，定时遛放，实时视频反馈。", "icon": null },
  //                 { "title": "宠物用品", "description": "精选优质口粮、玩具、窝垫，满足日常所需。", "icon": null }
  //               ]
  //             },
  //             "children": []
  //           },
  //           "steps": {
  //             "type": "Steps",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "轻松开启",
  //               "headline": "三步享受贴心服务",
  //               "description": "简单预约流程，让您的毛孩子快速体验专业服务。",
  //               "variant": "numbered-cards",
  //               "steps": [
  //                 { "title": "在线预约", "description": "通过电话或微信预约服务时间，我们为您安排。", "icon": null },
  //                 { "title": "到店体验", "description": "专业美容师或寄养师接待，了解宠物需求。", "icon": null },
  //                 { "title": "满意回家", "description": "服务完成后，您可以随时接回干净健康的毛孩子。", "icon": null }
  //               ]
  //             },
  //             "children": []
  //           },
  //           "cta": {
  //             "type": "CTA",
  //             "props": {
  //               "headline": "今天就开始宠爱您的毛孩子",
  //               "description": "预约即享首次美容 8 折优惠，寄养赠送宠物零食大礼包。",
  //               "primaryCta": { "label": "立即预约", "href": "/contact" },
  //               "secondaryCta": { "label": "查看服务详情", "href": "/services" },
  //               "variant": "gradient-panel"
  //             },
  //             "children": []
  //           }
  //         }
  //       }
  //     },
  //     "/about": {
  //       "layout": "main",
  //       "metadata": {
  //         "title": "关于我们 | 毛孩子小屋",
  //         "description": "了解毛孩子小屋的故事、理念和团队。"
  //       },
  //       "page": {
  //         "root": "about-page",
  //         "state": {},
  //         "elements": {
  //           "about-page": {
  //             "type": "PageStack",
  //             "props": { "spacing": "normal", "maxWidth": "narrow", "background": "default" },
  //             "children": ["about-hero", "about-features", "about-product"]
  //           },
  //           "about-hero": {
  //             "type": "Hero",
  //             "props": {
  //               "variant": "left-aligned",
  //               "badge": "关于我们",
  //               "headline": "因为爱，所以专业",
  //               "description": "毛孩子小屋成立于 2023 年，由一群资深宠物爱好者和专业美容师创建。我们相信每一只宠物都值得被温柔对待。",
  //               "primaryCta": null,
  //               "secondaryCta": null,
  //               "highlights": ["3 年服务经验", "1000+ 宠物家庭信赖", "专业持证团队"],
  //               "visual": {
  //                 "type": "image",
  //                 "src": "/api/resources/home-builder/qq20260206-145945-41d1e817-9600-458b-ac91-661d72a8d140.png",
  //                 "alt": "宠物寄养环境",
  //                 "title": null,
  //                 "subtitle": null,
  //                 "style": "rounded-photo"
  //               }
  //             },
  //             "children": []
  //           },
  //           "about-features": {
  //             "type": "Features",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "我们的优势",
  //               "headline": "为什么选择我们",
  //               "description": "安全、专业、透明，让您放心托付。",
  //               "columns": 2,
  //               "variant": "simple",
  //               "items": [
  //                 { "title": "专业团队", "description": "所有美容师持有高级宠物护理证书，寄养员具备急救知识。", "icon": null },
  //                 { "title": "透明环境", "description": "24 小时监控，您可随时在线查看宠物状态。", "icon": null }
  //               ]
  //             },
  //             "children": []
  //           },
  //           "about-product": {
  //             "type": "ProductPreview",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "服务展示",
  //               "headline": "看看我们的日常",
  //               "description": "干净整洁的环境，专业的护理流程，毛孩子们开心的笑容。",
  //               "image": null,
  //               "images": [
  //                 { "src": "/api/resources/home-builder/comfyui-00001-pvgta-1770282804-1-7f19f5d9-0222-4919-a340-d96b3606b594.png", "alt": "宠物美容护理" },
  //                 { "src": "/api/resources/home-builder/qq20260206-145945-41d1e817-9600-458b-ac91-661d72a8d140.png", "alt": "宠物寄养环境" }
  //               ],
  //               "cards": [
  //                 { "label": "服务宠物数量", "value": "500+" },
  //                 { "label": "好评率", "value": "98%" }
  //               ],
  //               "variant": "gallery"
  //             },
  //             "children": []
  //           }
  //         }
  //       }
  //     },
  //     "/services": {
  //       "layout": "main",
  //       "metadata": {
  //         "title": "服务项目 | 毛孩子小屋",
  //         "description": "了解我们的宠物美容、寄养和用品服务详情。"
  //       },
  //       "page": {
  //         "root": "services-page",
  //         "state": {},
  //         "elements": {
  //           "services-page": {
  //             "type": "PageStack",
  //             "props": { "spacing": "normal", "maxWidth": "container", "background": "default" },
  //             "children": ["services-features", "services-steps", "services-cta"]
  //           },
  //           "services-features": {
  //             "type": "Features",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "服务项目",
  //               "headline": "全方位宠物服务",
  //               "description": "根据您和毛孩子的需求，提供灵活选择。",
  //               "columns": 3,
  //               "variant": "cards",
  //               "items": [
  //                 { "title": "基础美容", "description": "含洗澡、吹干、梳毛、剪指甲。约 60 分钟。", "icon": null },
  //                 { "title": "高级美容", "description": "含基础美容 + 造型修剪、耳道清洁、牙齿护理。", "icon": null },
  //                 { "title": "短期寄养", "description": "1-3 天，每日遛放、喂食、陪伴。", "icon": null },
  //                 { "title": "长期寄养", "description": "4 天以上，定期反馈视频照片。", "icon": null },
  //                 { "title": "宠物用品", "description": "精选猫粮狗粮、零食、玩具、日用品。", "icon": null },
  //                 { "title": "健康咨询", "description": "免费提供宠物日常护理建议。", "icon": null }
  //               ]
  //             },
  //             "children": []
  //           },
  //           "services-steps": {
  //             "type": "Steps",
  //             "props": {
  //               "id": null,
  //               "eyebrow": "服务流程",
  //               "headline": "每一步都精心安排",
  //               "description": "从预约到完成，全程透明可控。",
  //               "variant": "timeline",
  //               "steps": [
  //                 { "title": "咨询与预约", "description": "了解需求，推荐适合的服务套餐。" },
  //                 { "title": "到店或上门", "description": "送宠物到店或预约上门接送（5 公里内免费）。" },
  //                 { "title": "服务进行", "description": "专业操作，实时发送照片。" },
  //                 { "title": "验收与反馈", "description": "服务完成，满意后付款。" }
  //               ]
  //             },
  //             "children": []
  //           },
  //           "services-cta": {
  //             "type": "CTA",
  //             "props": {
  //               "headline": "首次体验特惠",
  //               "description": "基础美容仅需 68 元（原价 98 元），寄养首日半价。",
  //               "primaryCta": { "label": "立即预约", "href": "/contact" },
  //               "secondaryCta": null,
  //               "variant": "banner"
  //             },
  //             "children": []
  //           }
  //         }
  //       }
  //     },
  //     "/contact": {
  //       "layout": "main",
  //       "metadata": {
  //         "title": "联系我们 | 毛孩子小屋",
  //         "description": "预约服务或咨询问题，随时联系我们。"
  //       },
  //       "page": {
  //         "root": "contact-page",
  //         "state": {},
  //         "elements": {
  //           "contact-page": {
  //             "type": "PageStack",
  //             "props": { "spacing": "normal", "maxWidth": "narrow", "background": "default" },
  //             "children": ["contact-form", "contact-info", "faq"]
  //           },
  //           "contact-form": {
  //             "type": "ContactForm",
  //             "props": {
  //               "id": "message",
  //               "eyebrow": "预约 & 咨询",
  //               "headline": "为您和毛孩子服务",
  //               "description": "填写信息，我们会在 2 小时内联系您。也可直接电话或邮件联系我们。",
  //               "submitLabel": "提交预约",
  //               "successMessage": "感谢您的预约！我们将尽快与您确认时间。",
  //               "fields": [
  //                 { "name": "name", "label": "您的姓名", "type": "text", "placeholder": "张三", "required": true, "options": null },
  //                 { "name": "email", "label": "邮箱", "type": "email", "placeholder": "example@email.com", "required": true, "options": null },
  //                 { "name": "phone", "label": "手机号", "type": "text", "placeholder": "15355267894", "required": true, "options": null },
  //                 { "name": "petType", "label": "宠物类型", "type": "select", "placeholder": "请选择", "required": false, "options": [{ "label": "猫咪", "value": "cat" }, { "label": "狗狗", "value": "dog" }, { "label": "其他", "value": "other" }] },
  //                 { "name": "message", "label": "需求描述", "type": "textarea", "placeholder": "例如：需要美容，贵宾犬，5公斤", "required": true, "options": null }
  //               ],
  //               "layout": "split-card",
  //               "sideContent": {
  //                 "title": "其他联系方式",
  //                 "items": ["电话：15355267894", "邮箱：123456789@qq.com", "地址：上海市嘉定区南翔镇", "营业时间：周一至周日 9:00-20:00"]
  //               }
  //             },
  //             "children": []
  //           },
  //           "contact-info": {
  //             "type": "ContactInfo",
  //             "props": {
  //               "id": null,
  //               "headline": "门店信息",
  //               "description": "欢迎来店参观，预约体验更佳。",
  //               "phone": "15355267894",
  //               "email": "123456789@qq.com",
  //               "address": "中国上海市嘉定区南翔镇",
  //               "variant": "cards"
  //             },
  //             "children": []
  //           },
  //           "faq": {
  //             "type": "FAQ",
  //             "props": {
  //               "headline": "常见问题",
  //               "items": [
  //                 { "question": "寄养需要自带食物吗？", "answer": "您可以自带，也可以使用我们提供的优质宠物粮。" },
  //                 { "question": "美容一般需要多久？", "answer": "基础美容约 1 小时，高级美容约 1.5-2 小时。" },
  //                 { "question": "可以上门接送吗？", "answer": "5 公里内免费上门接送，超出按距离收费。" }
  //               ],
  //               "variant": "accordion"
  //             },
  //             "children": []
  //           }
  //         }
  //       }
  //     }
  //   }
  // };
  // return spec;
  const provider = defaultProvider;
  const openai = getClient(provider) as OpenAI;
  onProgress?.({ stage: "starting" });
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
    log("request", { provider: provider.id, model: provider.model, stream: false });
    const response = await openai.chat.completions.create(await createDeepSeekRequest(input, provider));
    const content = response.choices[0]?.message?.content ?? "";
    log("response", { provider: provider.id, characters: content.length });
    console.info(logPrefix, "final-content", content);
    onProgress?.({ stage: "stream-complete", chunks: 1, characters: content.length });
    let parsed = extractJson(content);
    if (!parsed) {
      log("repair", { provider: provider.id, reason: "invalid-json", originalCharacters: content.length });
      const repairedContent = await repairJsonContent(openai, provider, content);
      console.info(logPrefix, "repaired-content", repairedContent);
      parsed = extractJson(repairedContent);
    }

    const spec = validateSpec(parsed);
    log("validation", { provider: provider.id, valid: Boolean(spec) });
    onProgress?.({ stage: "validation", valid: Boolean(spec) });
    return spec;
  } catch (error: any) {
    log("error", { provider: provider.id, message: error instanceof Error ? error.message : "Unknown AI generation error" });
    return null;
  }
}
