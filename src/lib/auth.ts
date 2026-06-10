import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";

export const AUTH_COOKIE = process.env.AUTH_COOKIE_NAME ?? "sj_session";
export const FIXED_EMAIL = "yinhuadong007@gmail.com";

export async function getCurrentUser() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: { include: { subscription: { include: { plan: true } } } } },
  });

  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function redirectIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
}

export function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
