import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readJsonBody<{ siteId?: string; name?: string; mime?: string; size?: number; dataUrl?: string }>(request);
  if (!body?.siteId || !body.name || !body.mime || !body.dataUrl) return NextResponse.json({ error: "Missing media payload" }, { status: 400 });
  const { siteId, name, mime, dataUrl } = body;
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const count = await prisma.mediaAsset.count({ where: { siteId } });
  if (count >= 50) return NextResponse.json({ error: "Media limit reached" }, { status: 400 });

  const asset = await prisma.mediaAsset.create({ data: { siteId, name, mime, size: Number(body.size ?? 0), dataUrl } });
  return NextResponse.json({ asset: { ...asset, createdAt: asset.createdAt.toISOString() } });
}
