import { prisma } from "./db";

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
  const index = files.find((file) => file.path === "index.html");
  return index?.content ?? "<main><h1>No preview available</h1></main>";
}
