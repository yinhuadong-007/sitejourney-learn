"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Plus, Sparkles } from "lucide-react";
import { Button } from "./ui/button";
import { WebsiteCreateFlow } from "./website-create-flow";

type WebsiteListItem = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  creditsUsed: number;
  creditsTotal: number;
};

export function WebsitesClient({ sites }: { sites: WebsiteListItem[] }) {
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Websites</h1>
          <p className="mt-1 text-sm text-slate-500">Create and manage your generated websites.</p>
        </div>
        <Button type="button" variant="primary" data-testid="create-website-primary" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" />
          Create website
        </Button>
      </div>

      {sites.length === 0 ? (
        <section className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-blue-700" />
          <h2 className="mt-4 font-semibold">No websites yet</h2>
          <p className="mt-2 text-sm text-slate-500">Start with the SiteJourney AI creation flow.</p>
          <Button type="button" className="mt-5" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            Create website
          </Button>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => (
            <Link key={site.id} href={`/site/${site.id}`} className="group rounded-lg border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold text-slate-950">{site.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{site.description}</p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-blue-700" />
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>{new Date(site.createdAt).toLocaleDateString()}</span>
                <span>{site.creditsTotal - site.creditsUsed} credits remaining</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <WebsiteCreateFlow open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
