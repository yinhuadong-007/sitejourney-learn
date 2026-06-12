import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";

export async function GET(_: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { siteId } = await params;
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    include: {
      files: true,
      mediaAssets: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    site: {
      ...site,
      createdAt: site.createdAt.toISOString(),
      updatedAt: site.updatedAt.toISOString(),
      files: site.files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })),
      mediaAssets: site.mediaAssets.map((asset) => ({ ...asset, createdAt: asset.createdAt.toISOString() })),
    },
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { siteId } = await params;
  const body = await readJsonBody<Record<string, unknown>>(request);
  if (!body) return NextResponse.json({ error: "Missing request body" }, { status: 400 });
  const site = await prisma.site.findUnique({ where: { id: siteId }, include: { history: true } });
  if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "settings") {
    const updated = await prisma.site.update({
      where: { id: siteId },
      data: {
        title: String(body.title ?? ""),
        description: String(body.description ?? ""),
        faviconUrl: body.faviconUrl ? String(body.faviconUrl) : null,
      },
    });
    return NextResponse.json({ site: { title: updated.title, description: updated.description, faviconUrl: updated.faviconUrl } });
  }

  if (body.action === "file") {
    await prisma.siteFile.update({
      where: { siteId_path: { siteId, path: String(body.path) } },
      data: { content: String(body.content ?? "") },
    });
    const files = await prisma.siteFile.findMany({ where: { siteId }, orderBy: { path: "asc" } });
    return NextResponse.json({ files: files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })) });
  }

  if (body.action === "revert") {
    const history = await prisma.siteHistory.findUnique({ where: { id: String(body.historyId) } });
    if (!history || history.siteId !== siteId) return NextResponse.json({ error: "History not found" }, { status: 404 });
    const snapshot = JSON.parse(history.snapshot) as Record<string, string>;
    for (const [path, content] of Object.entries(snapshot)) {
      await prisma.siteFile.upsert({
        where: { siteId_path: { siteId, path } },
        update: { content },
        create: { siteId, path, content },
      });
    }
    const files = await prisma.siteFile.findMany({ where: { siteId }, orderBy: { path: "asc" } });
    return NextResponse.json({ files: files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })) });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
