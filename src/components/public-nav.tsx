import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function PublicNav() {
  const user = await getCurrentUser();

  return (
    <header className="fixed left-1/2 top-4 z-30 flex w-[min(1020px,calc(100%-32px))] -translate-x-1/2 items-center justify-between rounded-lg border border-white/70 bg-white/78 px-5 py-3 shadow-lg backdrop-blur">
      <Link href="/" className="flex items-center gap-2 text-xl font-bold text-blue-950">
        <span className="h-5 w-9 skew-x-[-16deg] rounded bg-gradient-to-br from-blue-950 to-blue-600" />
        SiteJourney
      </Link>
      <nav className="hidden items-center gap-8 text-sm font-medium text-slate-700 md:flex">
        <Link href="/">Home</Link>
        <Link href="/#about">About</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/support">Support</Link>
      </nav>
      <div className="flex items-center gap-2">
        <Link className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" href={user ? "/dashboard" : "/login"}>
          {user ? "Dashboard" : "Log In"}
        </Link>
        <Link className="rounded-md bg-blue-950 px-3 py-2 text-sm font-semibold text-white shadow" href={user ? "/site/4bb4ce57-46fa-4de5-98d1-8b826e87c36a" : "/signup"}>
          {user ? "Editor" : "Sign Up"}
        </Link>
      </div>
    </header>
  );
}
