import Link from "next/link";
import type { ReactNode } from "react";
import { Globe2, Home, Inbox, LayoutGrid, Settings, Sparkles, WalletCards } from "lucide-react";
import { requireUser } from "@/lib/auth";

const nav = [
  ["Dashboard", "/dashboard", Home],
  ["Websites", "/dashboard/websites", LayoutGrid],
  ["Inbox", "/dashboard/inbox", Inbox],
  ["Domains", "/dashboard/domains", Globe2],
  ["Studio", "/dashboard/studio", Sparkles],
  ["Plans", "/dashboard/plans", WalletCards],
  ["Settings", "/dashboard/settings", Settings],
] as const;

export async function DashboardShell({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white p-5 md:block">
        <Link href="/" className="text-xl font-bold text-blue-950">SiteJourney</Link>
        <nav className="mt-8 space-y-1">
          {nav.map(([label, href, Icon]) => (
            <Link key={href} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950" href={href}>
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="md:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div>
            <p className="text-sm text-slate-500">Welcome back</p>
            <h1 className="font-semibold">{user.name}</h1>
          </div>
          <Link href="/dashboard/websites" className="rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white">
            Websites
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
