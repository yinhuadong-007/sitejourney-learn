import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";

export async function GET() {
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ plans });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await readJsonBody<{ plan?: string }>(request);
  const plan = body?.plan;
  if (!plan) return NextResponse.json({ error: "Missing plan" }, { status: 400 });
  const nextPlan = await prisma.plan.findUnique({ where: { slug: plan } });
  if (!nextPlan) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });

  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: { planId: nextPlan.id },
    create: { userId: user.id, planId: nextPlan.id },
  });

  return NextResponse.json({ ok: true, plan: nextPlan.slug });
}
