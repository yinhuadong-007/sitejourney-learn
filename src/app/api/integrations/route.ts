import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readJsonBody<{ siteId?: string; provider?: string; value?: string }>(request);
  if (!body?.siteId || !body.provider) return NextResponse.json({ error: "Missing integration payload" }, { status: 400 });
  const { siteId, provider } = body;
  const value = body.value ?? "";
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const integration = await prisma.integration.upsert({
    where: { siteId_provider: { siteId, provider } },
    update: { value },
    create: { siteId, provider, value },
  });
  return NextResponse.json({ integration });
}
