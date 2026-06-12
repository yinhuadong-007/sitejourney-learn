export type PreviewFile = {
  path: string;
  content: string;
};

export function getIndexHtml(files: PreviewFile[]) {
  return files.find((file) => file.path === "index.html")?.content ?? "<main><h1>No preview available</h1></main>";
}

export function renderPreviewDocument(files: PreviewFile[]) {
  const html = getIndexHtml(files);
  const styles = files.find((file) => file.path === "styles.css")?.content;
  const script = files.find((file) => file.path === "script.js")?.content;

  return inlineLocalPreviewAssets(html, { styles, script });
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

function escapeInlineScript(script: string) {
  return script.replace(/<\/script/gi, "<\\/script");
}
