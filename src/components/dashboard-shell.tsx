import Link from "next/link";
import type { ReactNode } from "react";
import { LayoutGrid } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { DashboardNav } from "./dashboard-nav";

export async function DashboardShell({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white p-5 md:block">
        <Link href="/" className="text-xl font-bold text-blue-950">SiteJourney</Link>
        <DashboardNav />
      </aside>
      <main className="md:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div>
            <p className="text-sm text-slate-500">Welcome back</p>
            <h1 className="font-semibold">{user.name}</h1>
          </div>
          <Link href="/site/4bb4ce57-46fa-4de5-98d1-8b826e87c36a" className="rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white">
            Open Editor
          </Link>
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

export function EmptyPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <LayoutGrid className="mx-auto h-8 w-8 text-slate-400" />
      <h2 className="mt-4 font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-slate-500">{body}</p>
    </div>
  );
}
