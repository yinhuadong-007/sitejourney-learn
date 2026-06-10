import Link from "next/link";
import { EmptyPanel, StatCard } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const user = await requireUser();
  const [sites, unread] = await Promise.all([
    prisma.site.count({ where: { userId: user.id } }),
    prisma.inboxMessage.count({ where: { userId: user.id, unread: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Websites" value={`${Math.max(sites - 1, 0)} websites`} />
        <StatCard label="Unread inbox" value={`${unread} unread`} />
        <StatCard label="Current plan" value={user.subscription?.plan.name ?? "Free"} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/site/4bb4ce57-46fa-4de5-98d1-8b826e87c36a" className="rounded-lg border border-slate-200 bg-white p-5 hover:border-blue-300">
          <h2 className="font-semibold">Continue DongHua</h2>
          <p className="mt-2 text-sm text-slate-500">Open the captured site editor with chat, preview, tools, and credits.</p>
        </Link>
        <EmptyPanel title="No published websites" body="The captured dashboard shows no websites in the visible list." />
      </div>
    </div>
  );
}
