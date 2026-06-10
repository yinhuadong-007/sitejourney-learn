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
        <StatCard label="Websites" value={`${sites} websites`} />
        <StatCard label="Unread inbox" value={`${unread} unread`} />
        <StatCard label="Current plan" value={user.subscription?.plan.name ?? "Free"} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/dashboard/websites" className="rounded-lg border border-slate-200 bg-white p-5 hover:border-blue-300">
          <h2 className="font-semibold">Create or manage websites</h2>
          <p className="mt-2 text-sm text-slate-500">Open your generated websites or start a new SiteJourney AI build.</p>
        </Link>
        <EmptyPanel title="No published websites" body="The captured dashboard shows no websites in the visible list." />
      </div>
    </div>
  );
}
