import Link from "next/link";
import type { ReactNode } from "react";
import { PublicNav } from "./public-nav";

export async function SimplePublicPage({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50">
      <PublicNav />
      <section className="mx-auto w-[min(980px,calc(100%-32px))] pt-32">
        <p className="text-sm font-semibold uppercase tracking-[.2em] text-blue-700">{eyebrow}</p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-950">{title}</h1>
        <div className="mt-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
        <Link href="/" className="mt-8 inline-block text-sm font-medium text-blue-700">Back home</Link>
      </section>
    </main>
  );
}
