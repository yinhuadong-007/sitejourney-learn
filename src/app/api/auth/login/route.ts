import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, FIXED_EMAIL } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const user = await prisma.user.findUnique({ where: { email: FIXED_EMAIL } });
  if (!user) return NextResponse.json({ error: "Seed user missing" }, { status: 500 });

  const token = randomUUID();
  await prisma.session.create({
    data: {
      token,
      userId: user.id,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    },
  });
  (await cookies()).set(AUTH_COOKIE, token, { path: "/", httpOnly: true, sameSite: "lax" });
  return NextResponse.json({ ok: true });
}
