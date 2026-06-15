export type TemplateSource = "launch-ui" | "awesome-landing-pages";

export type TemplateFile = {
  path: "index.html" | "styles.css" | "script.js";
  content: string;
};

export type WebsiteTemplate = {
  slug: string;
  name: string;
  source: TemplateSource;
  sourceUrl: string;
  category: "saas";
  description: string;
  tags: string[];
  previewUrl?: string;
  license: "MIT";
  files: TemplateFile[];
};

export type TemplateSummary = Omit<WebsiteTemplate, "files">;

type TemplateFilters = {
  category?: string | null;
  source?: string | null;
  q?: string | null;
};

const launchSourceUrl = "https://github.com/launch-ui/launch-ui";
const awesomeSourceUrl = "https://github.com/PaulleDemon/awesome-landing-pages#saas-landing-pages";

function createHtmlTemplate({
  name,
  eyebrow,
  headline,
  description,
  cta,
  sections,
}: {
  name: string;
  eyebrow: string;
  headline: string;
  description: string;
  cta: string;
  sections: [string, string][];
}) {
  const sectionMarkup = sections
    .map(([title, body]) => `<article><h2>${title}</h2><p>${body}</p></article>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${name}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="site-header">
    <strong>${name}</strong>
    <nav><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#contact">Contact</a></nav>
  </header>
  <main>
    <section class="hero">
      <p class="eyebrow">${eyebrow}</p>
      <h1>${headline}</h1>
      <p class="lede">${description}</p>
      <a class="button" href="#contact">${cta}</a>
    </section>
    <section id="features" class="feature-grid">${sectionMarkup}</section>
  </main>
  <footer id="contact">Built with SiteJourney template library.</footer>
  <script src="script.js"></script>
</body>
</html>`;
}

function createStylesTemplate(accent: string, background: string, foreground = "#101827") {
  return `:root{color-scheme:light;--accent:${accent};--background:${background};--foreground:${foreground}}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,Arial,sans-serif;background:var(--background);color:var(--foreground)}
a{color:inherit;text-decoration:none}
.site-header{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:24px 8vw;background:rgba(255,255,255,.82);border-bottom:1px solid rgba(15,23,42,.1);backdrop-filter:blur(12px)}
.site-header nav{display:flex;gap:20px;font-size:14px;color:#475569}
.hero{min-height:620px;display:grid;align-content:center;gap:22px;padding:72px 8vw;background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(255,255,255,.54))}
.eyebrow{margin:0;color:var(--accent);font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
h1{max-width:920px;margin:0;font-size:clamp(42px,7vw,88px);line-height:.95;letter-spacing:0}
.lede{max-width:700px;margin:0;color:#475569;font-size:20px;line-height:1.7}
.button{display:inline-flex;width:max-content;border-radius:8px;background:var(--accent);padding:13px 18px;color:white;font-weight:800;box-shadow:0 18px 40px rgba(15,23,42,.16)}
.feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;padding:56px 8vw}
article{border:1px solid rgba(15,23,42,.1);border-radius:8px;background:white;padding:24px;box-shadow:0 12px 32px rgba(15,23,42,.06)}
article h2{margin:0 0 10px;font-size:20px}
article p{margin:0;color:#64748b;line-height:1.65}
footer{padding:32px 8vw;color:#64748b}
@media (max-width:760px){.site-header{align-items:flex-start;flex-direction:column}.site-header nav{flex-wrap:wrap}.feature-grid{grid-template-columns:1fr}.hero{min-height:520px}}`;
}

function createScriptTemplate(name: string) {
  return `console.log("${name} template loaded");`;
}

const templates: WebsiteTemplate[] = [
  {
    slug: "launch-ui-starter",
    name: "Launch UI Starter",
    source: "launch-ui",
    sourceUrl: launchSourceUrl,
    category: "saas",
    description: "A polished SaaS starter inspired by Launch UI's Next.js, shadcn/ui, and Tailwind component kit.",
    tags: ["nextjs", "shadcn", "tailwind", "startup"],
    previewUrl: "https://www.launchuicomponents.com/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "Launch UI Starter",
          eyebrow: "Component-ready SaaS launch",
          headline: "Give your big idea the design system it deserves.",
          description: "A conversion-focused landing page structure for technical products, startup launches, and AI-powered applications.",
          cta: "Start from this template",
          sections: [
            ["Reusable sections", "Hero, feature, pricing, FAQ, CTA, and footer patterns for fast iteration."],
            ["Modern stack", "Designed for React, Tailwind, shadcn-style primitives, and accessible UI details."],
            ["Launch-focused", "Clear messaging blocks for product value, social proof, and customer action."],
          ],
        }),
      },
      { path: "styles.css", content: createStylesTemplate("#2563eb", "#f8fafc") },
      { path: "script.js", content: createScriptTemplate("Launch UI Starter") },
    ],
  },
  {
    slug: "simple-finance",
    name: "Simple Finance",
    source: "awesome-landing-pages",
    sourceUrl: awesomeSourceUrl,
    category: "saas",
    description: "A clean finance SaaS landing page for budgeting, analytics, and money management products.",
    tags: ["finance", "analytics", "dashboard", "saas"],
    previewUrl: "https://finance-saas-template.netlify.app/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "Simple Finance",
          eyebrow: "Finance operations without friction",
          headline: "Understand cash flow before it becomes a problem.",
          description: "Track spend, forecasts, invoices, and runway in one calm workspace built for modern finance teams.",
          cta: "Plan smarter",
          sections: [
            ["Live forecasting", "Model cash positions with scenario planning and always-current inputs."],
            ["Spend controls", "Keep budgets, approvals, and vendor activity visible across the company."],
            ["Board-ready reports", "Turn operating data into concise monthly finance updates."],
          ],
        }),
      },
      { path: "styles.css", content: createStylesTemplate("#059669", "#f3fbf7") },
      { path: "script.js", content: createScriptTemplate("Simple Finance") },
    ],
  },
  {
    slug: "celestial-saas",
    name: "CelestialSaaS",
    source: "awesome-landing-pages",
    sourceUrl: awesomeSourceUrl,
    category: "saas",
    description: "A refined product landing page for ambitious SaaS teams with a premium, spacious presentation.",
    tags: ["productivity", "teams", "premium", "saas"],
    previewUrl: "https://celestialsaas.netlify.app/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "CelestialSaaS",
          eyebrow: "Work orchestration for growing teams",
          headline: "Coordinate every launch from one command center.",
          description: "Plan campaigns, track dependencies, and keep leadership aligned without building another spreadsheet maze.",
          cta: "Coordinate the next launch",
          sections: [
            ["Shared timelines", "Keep goals, owners, and launch milestones synchronized across teams."],
            ["Executive clarity", "Surface the right status, risk, and decision data without noisy updates."],
            ["Operating rhythm", "Create repeatable workflows for product, marketing, and customer teams."],
          ],
        }),
      },
      { path: "styles.css", content: createStylesTemplate("#7c3aed", "#fbf8ff") },
      { path: "script.js", content: createScriptTemplate("CelestialSaaS") },
    ],
  },
  {
    slug: "ai-saas",
    name: "AI SaaS",
    source: "awesome-landing-pages",
    sourceUrl: awesomeSourceUrl,
    category: "saas",
    description: "An AI product landing page for assistants, agents, automation tools, and developer workflows.",
    tags: ["ai", "automation", "agents", "developer-tools"],
    previewUrl: "https://ai-code.netlify.app/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "AI SaaS",
          eyebrow: "AI workflows that ship",
          headline: "Turn messy requests into production-ready work.",
          description: "Give teams an AI workspace that understands context, drafts changes, and keeps every decision auditable.",
          cta: "Automate the workflow",
          sections: [
            ["Context-aware agents", "Connect project knowledge, docs, and issue history before the first response."],
            ["Human review loops", "Route important actions through clear approval and verification checkpoints."],
            ["Measurable output", "Track cycle time, quality signals, and completed work across every AI run."],
          ],
        }),
      },
      { path: "styles.css", content: createStylesTemplate("#0891b2", "#f0fdfa") },
      { path: "script.js", content: createScriptTemplate("AI SaaS") },
    ],
  },
  {
    slug: "saasy-dark",
    name: "SaaSy Dark",
    source: "awesome-landing-pages",
    sourceUrl: awesomeSourceUrl,
    category: "saas",
    description: "A dark SaaS landing page for infrastructure, security, observability, and developer products.",
    tags: ["dark", "infrastructure", "security", "developer-tools"],
    previewUrl: "https://saasy-dark.netlify.app/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "SaaSy Dark",
          eyebrow: "Reliable infrastructure for serious teams",
          headline: "Operate critical systems with fewer surprises.",
          description: "Monitor changes, control releases, and respond to incidents from a hardened operational cockpit.",
          cta: "Harden operations",
          sections: [
            ["Release confidence", "Ship with progressive rollout controls, health gates, and instant rollback."],
            ["Signal over noise", "Prioritize the alerts that matter with correlated traces, logs, and deploy data."],
            ["Security posture", "Keep access, audit trails, and policy checks visible at every layer."],
          ],
        }),
      },
      {
        path: "styles.css",
        content: createStylesTemplate("#38bdf8", "#020617", "#e2e8f0").replaceAll("background:white", "background:#0f172a").replaceAll("color:#64748b", "color:#94a3b8").replaceAll("color:#475569", "color:#cbd5e1"),
      },
      { path: "script.js", content: createScriptTemplate("SaaSy Dark") },
    ],
  },
  {
    slug: "pixa-ai",
    name: "Pixa Ai",
    source: "awesome-landing-pages",
    sourceUrl: awesomeSourceUrl,
    category: "saas",
    description: "A creative AI SaaS landing page for image generation, design automation, and content production.",
    tags: ["ai", "creative", "design", "content"],
    previewUrl: "https://pixapage.netlify.app/",
    license: "MIT",
    files: [
      {
        path: "index.html",
        content: createHtmlTemplate({
          name: "Pixa Ai",
          eyebrow: "Creative production at AI speed",
          headline: "Generate campaign-ready visuals from one brief.",
          description: "Create brand-safe images, social assets, and product concepts with reusable art direction and review flows.",
          cta: "Create assets",
          sections: [
            ["Brand memory", "Preserve colors, tone, and composition rules across every generation."],
            ["Batch creation", "Produce variants for channels, formats, and audiences in minutes."],
            ["Approval-ready", "Package assets, notes, and usage rights for quick stakeholder signoff."],
          ],
        }),
      },
      { path: "styles.css", content: createStylesTemplate("#db2777", "#fff7fb") },
      { path: "script.js", content: createScriptTemplate("Pixa Ai") },
    ],
  },
];

function summarize(template: WebsiteTemplate): TemplateSummary {
  const { files: _files, ...summary } = template;
  return summary;
}

export function listTemplates(filters: TemplateFilters = {}) {
  const category = filters.category?.trim().toLowerCase();
  const source = filters.source?.trim().toLowerCase();
  const query = filters.q?.trim().toLowerCase();

  return templates
    .filter((template) => !category || template.category === category)
    .filter((template) => !source || template.source === source)
    .filter((template) => {
      if (!query) return true;
      const searchable = [template.name, template.description, template.slug, ...template.tags].join(" ").toLowerCase();
      return searchable.includes(query);
    })
    .map(summarize);
}

export function getTemplate(slug: string) {
  return templates.find((template) => template.slug === slug);
}
