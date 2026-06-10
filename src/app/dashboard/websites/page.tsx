import Link from "next/link";
import { ChevronDown, ExternalLink, Globe2, RefreshCw } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function statusLabel(site: { publishedHtml: string | null }) {
  return site.publishedHtml ? "Published" : "Draft";
}

function statusClass(site: { publishedHtml: string | null }) {
  return site.publishedHtml
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-slate-200 bg-slate-100 text-slate-600";
}

export default async function WebsitesPage() {
  const user = await requireUser();
  const sites = await prisma.site.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
  });

  const publishedCount = sites.filter((site) => Boolean(site.publishedHtml)).length;
  const draftCount = sites.length - publishedCount;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Websites</h1>
        <p className="mt-1 text-sm text-slate-500">Manage the sites captured in your dashboard and jump back into the editor.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Websites</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{sites.length} total</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Published</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{publishedCount} live</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Drafts</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{draftCount} draft{draftCount === 1 ? "" : "s"}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Globe2 className="h-4 w-4 text-slate-500" />
            All websites
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Globe2 className="h-4 w-4 text-slate-500" />
            All types
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
            aria-label="Refresh websites"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <Link
            href="/dashboard/studio"
            className="inline-flex h-10 items-center rounded-md border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 shadow-sm transition hover:bg-slate-50"
          >
            Websites Settings
          </Link>
        </div>
      </div>

      {sites.length ? (
        <div className="space-y-3">
          {sites.map((site) => (
            <article
              key={site.id}
              className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:px-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Globe2 className="h-4 w-4 shrink-0 text-slate-400" />
                    <h2 className="truncate text-base font-semibold text-slate-950">{site.title}</h2>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                        statusClass(site),
                      )}
                    >
                      {statusLabel(site)}
                    </span>
                  </div>
                  <p className="max-w-3xl text-sm leading-6 text-slate-600">
                    {site.description}
                  </p>
                  <p className="text-sm text-slate-500">
                    Prompt: {site.prompt}
                  </p>
                  <p className="text-sm text-slate-500">
                    Credits used {site.creditsUsed} of {site.creditsTotal}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                  <p className="text-sm text-slate-500">{formatDate(site.updatedAt)}</p>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/site/${site.id}`}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 transition hover:bg-slate-50"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Open editor
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Globe2 className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-950">No published websites</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
            The dashboard has no visible website entries yet. Open the editor to publish the first captured site.
          </p>
          <Link
            href="/dashboard/studio"
            className="mt-6 inline-flex h-10 items-center rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Open Studio
          </Link>
        </section>
      )}
    </div>
  );
}
