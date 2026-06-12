import { prisma } from "./db";
import { renderPreviewDocument } from "./site-preview";

export async function getPrimarySite(userId?: string) {
  return prisma.site.findFirst({
    where: userId ? { userId } : undefined,
    include: {
      files: { orderBy: { path: "asc" } },
      editorMessages: { orderBy: { createdAt: "asc" } },
      mediaAssets: { orderBy: { createdAt: "desc" } },
      history: { orderBy: { version: "desc" } },
      integrations: true,
      tables: true,
    },
  });
}

export function renderPreview(files: { path: string; content: string }[]) {
  return renderPreviewDocument(files);
}
