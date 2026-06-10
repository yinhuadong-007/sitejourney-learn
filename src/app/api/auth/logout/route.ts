import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { token } });
  (await cookies()).delete(AUTH_COOKIE);
  return NextResponse.json({ ok: true });
}
