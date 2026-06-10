"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe2, Home, Inbox, LayoutGrid, Settings, Sparkles, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  ["Dashboard", "/dashboard", Home],
  ["Websites", "/dashboard/websites", LayoutGrid],
  ["Inbox", "/dashboard/inbox", Inbox],
  ["Domains", "/dashboard/domains", Globe2],
  ["Studio", "/dashboard/studio", Sparkles],
  ["Plans", "/dashboard/plans", WalletCards],
  ["Settings", "/dashboard/settings", Settings],
] as const;

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-8 space-y-1">
      {nav.map(([label, href, Icon]) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
              active ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
            )}
          >
            <Icon className={cn("h-4 w-4", active ? "text-blue-700" : "text-slate-500")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
