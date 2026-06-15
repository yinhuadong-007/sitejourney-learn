import { renderNextAppSpecToStaticMarkup } from "@/lib/website-builder/render-spec-static";
import type { SiteJourneySpecFile } from "@/lib/website-builder/json-render-site";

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

  const document = injectEditorPreviewOverrides(inlineLocalPreviewAssets(html, { styles, script }));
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
</style>`;

  if (html.includes('data-sitejourney-preview="editor-overrides"')) return html;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${overrideTag}\n</head>`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b[^>]*>/i, (match) => `${match}\n${overrideTag}`);
  return `${overrideTag}\n${html}`;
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
  document.addEventListener("click",function(e){
    var a=e.target;
    while(a&&a.tagName!=="A")a=a.parentElement;
    if(!a)return;
    var href=a.getAttribute("href");
    if(!href)return;
    if(href.charAt(0)==="#"&&href.length>1){
      e.preventDefault();
      var id=href.slice(1);
      var target=document.getElementById(id);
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
