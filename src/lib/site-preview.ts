import { renderNextAppSpecToStaticMarkup } from "@/lib/website-builder/render-spec-static";
import type { SiteJourneySpecFile } from "@/lib/website-builder/json-render-site";
import { ICONIFY_RUNTIME_URL } from "@/lib/website-builder/render-spec-static";

export type PreviewFile = {
  path: string;
  content: string;
};

export function getIndexHtml(files: PreviewFile[]) {
  return files.find((file) => file.path === "index.html")?.content ?? "<main><h1>No preview available</h1></main>";
}

export function renderPreviewDocument(files: PreviewFile[], routePath = "/") {
  const baseHtml = getIndexHtml(files);
  const html = renderRouteDocument(baseHtml, files, routePath);
  const styles = files.find((file) => file.path === "styles.css")?.content;
  const script = files.find((file) => file.path === "script.js")?.content;

  const document = injectEditorPreviewOverrides(injectIconifyRuntime(inlineLocalPreviewAssets(html, { styles, script })));
  return script?.includes("sitejourney:navigate") ? document : injectFallbackScript(document);
}

function renderRouteDocument(baseHtml: string, files: PreviewFile[], routePath: string) {
  const specFile = getSiteJourneySpecFile(files);
  if (!specFile) return baseHtml;

  try {
    const bodyHtml = renderNextAppSpecToStaticMarkup(specFile.spec, routePath) || "";
    return injectBodyContent(baseHtml, bodyHtml);
  } catch {
    return baseHtml;
  }
}

function getSiteJourneySpecFile(files: PreviewFile[]): SiteJourneySpecFile | null {
  const raw = files.find((file) => file.path === "sitejourney.spec.json")?.content;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as SiteJourneySpecFile;
    if (!parsed || parsed.format !== "sitejourney-json-render-next" || !parsed.spec) return null;
    return parsed;
  } catch {
    return null;
  }
}

function inlineLocalPreviewAssets(html: string, assets: { styles?: string; script?: string }) {
  let document = html;

  if (assets.styles) {
    const styleTag = `<style data-sitejourney-preview="styles.css">\n${assets.styles}\n</style>`;
    document = document.replace(/<link\b[^>]*href=["'](?:\.\/)?styles\.css["'][^>]*>\s*/i, styleTag);
  }

  if (assets.script) {
    const scriptTag = `<script data-sitejourney-preview="script.js">\n${escapeInlineScript(assets.script)}\n</script>`;
    document = document.replace(/<script\b[^>]*src=["'](?:\.\/)?script\.js["'][^>]*>\s*<\/script>\s*/i, scriptTag);
  }

  return document;
}

function injectEditorPreviewOverrides(html: string) {
  const overrideTag = `<style data-sitejourney-preview="editor-overrides">
.sj-eyebrow,
.sj-badge{
  display:none !important;
}
.sj-nav{
  position:sticky !important;
  top:0 !important;
  z-index:60 !important;
  background:color-mix(in srgb,var(--sj-bg, #070a16) 72%, transparent) !important;
  -webkit-backdrop-filter:blur(18px) saturate(1.2) !important;
  backdrop-filter:blur(18px) saturate(1.2) !important;
  border-bottom:1px solid color-mix(in srgb,var(--sj-line, rgba(255,255,255,.14)) 92%, rgba(255,255,255,.08)) !important;
  box-shadow:0 16px 44px rgba(2,6,23,.22) !important;
}
body > header:first-of-type,
body > nav:first-of-type,
body > .site-header:first-child,
body > .navbar:first-child,
body > .nav-header:first-child,
body > *:first-child > header:first-of-type,
body > *:first-child > nav:first-of-type,
body > *:first-child > .site-header:first-child,
body > *:first-child > .navbar:first-child,
body > *:first-child > .nav-header:first-child{
  position:sticky !important;
  top:0 !important;
  z-index:60 !important;
}
</style>`;

  if (html.includes('data-sitejourney-preview="editor-overrides"')) return html;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${overrideTag}\n</head>`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b[^>]*>/i, (match) => `${match}\n${overrideTag}`);
  return `${overrideTag}\n${html}`;
}

function injectIconifyRuntime(html: string) {
  if (html.includes(ICONIFY_RUNTIME_URL) || html.includes('data-sitejourney-preview="iconify-runtime"')) return html;

  const runtimeTag = `<script data-sitejourney-preview="iconify-runtime" src="${ICONIFY_RUNTIME_URL}"></script>`;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${runtimeTag}\n</head>`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b[^>]*>/i, (match) => `${match}\n${runtimeTag}`);
  return `${runtimeTag}\n${html}`;
}

function injectBodyContent(html: string, bodyContent: string) {
  const bodyOpenMatch = html.match(/<body\b[^>]*>/i);
  if (!bodyOpenMatch || bodyOpenMatch.index == null) return html;

  const bodyStart = bodyOpenMatch.index + bodyOpenMatch[0].length;
  const scriptIndex = html.indexOf('<script id="sitejourney-spec"', bodyStart);
  const scriptFallbackIndex = html.indexOf("<script", bodyStart);
  const bodyEnd = scriptIndex >= 0 ? scriptIndex : scriptFallbackIndex >= 0 ? scriptFallbackIndex : html.indexOf("</body>", bodyStart);
  if (bodyEnd < 0) return html;

  return `${html.slice(0, bodyStart)}\n${bodyContent}\n${html.slice(bodyEnd)}`;
}

function escapeInlineScript(script: string) {
  return script.replace(/<\/script/gi, "<\\/script");
}

function buildRouteNavigationFallbackScript() {
  return `<script data-sitejourney-preview="route-fallback">
(function(){
  function resolveAnchorTarget(doc,id){
    var exact=doc.getElementById(id);
    if(exact)return exact;
    return doc.querySelector('[data-sitejourney-anchor-alias~="'+id+'"]');
  }
  document.addEventListener("click",function(e){
    var a=e.target;
    while(a&&a.tagName!=="A")a=a.parentElement;
    if(!a)return;
    var href=a.getAttribute("href");
    if(!href)return;
    if(href.charAt(0)==="#"&&href.length>1){
      e.preventDefault();
      var id=href.slice(1);
      var target=resolveAnchorTarget(document,id);
      if(target){target.scrollIntoView({behavior:"smooth",block:"start"});}
      history.replaceState(null,"",href);
      return;
    }
    if(href.charAt(0)==="/"){
      e.preventDefault();
      try{parent.postMessage({type:"sitejourney:navigate",route:href},"*");}catch(_){}
    }
  },true);
})();
</script>`;
}

function injectFallbackScript(document: string) {
  return document.replace(/<\/body>/i, `${buildRouteNavigationFallbackScript()}\n</body>`);
}
