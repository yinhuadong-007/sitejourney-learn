import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { storeImageResource } from "@/lib/media-storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size <= 0) return NextResponse.json({ error: "Missing media file" }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Only image uploads are supported" }, { status: 400 });

  const siteId = asString(formData.get("siteId")).trim();
  if (siteId) {
    const site = await prisma.site.findUnique({ where: { id: siteId }, select: { id: true, userId: true } });
    if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const count = await prisma.mediaAsset.count({ where: { siteId } });
    if (count >= 50) return NextResponse.json({ error: "Media limit reached" }, { status: 400 });
  }

  const scope = siteId ? `sites/${siteId}` : "home-builder";
  const uploaded = await storeImageResource(file, scope);

  if (siteId) {
    const asset = await prisma.mediaAsset.create({
      data: {
        siteId,
        name: uploaded.name,
        mime: uploaded.mime,
        size: uploaded.size,
        url: uploaded.url,
      },
    });
    return NextResponse.json({ asset: serializeAsset(asset) });
  }

  return NextResponse.json({
    asset: {
      id: randomUUID(),
      name: uploaded.name,
      mime: uploaded.mime,
      size: uploaded.size,
      url: uploaded.url,
      createdAt: new Date().toISOString(),
    },
  });
}

function asString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : "";
}

function serializeAsset(asset: { id: string; name: string; mime: string; size: number; url: string | null; dataUrl?: string | null; createdAt: Date }) {
  return {
    ...asset,
    createdAt: asset.createdAt.toISOString(),
  };
}
