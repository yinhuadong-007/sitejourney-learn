import { Sparkles } from "lucide-react";
import Link from "next/link";
import { PublicNav } from "@/components/public-nav";
import { HomeBuilder } from "@/components/home-builder";

export default function Home() {
  return (
    <main>
      <section className="mountain-hero relative min-h-screen overflow-hidden">
        <PublicNav />
        <div className="relative z-10 mx-auto grid min-h-screen w-[min(1160px,calc(100%-32px))] place-items-center pb-16 pt-28 text-center">
          <div className="w-full">
            <h1 className="text-[76px] font-normal leading-none text-blue-950 sm:text-[96px]">
              Your Website <span className="font-serif italic text-slate-950">Journey</span>
            </h1>
            <p className="mt-5 text-lg tracking-[.45em] text-slate-700">Think It · Generate It · Launch It</p>
            <div className="mt-9 glass-chip relative overflow-hidden rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-6 py-2.5 text-base font-medium text-foreground/80 shadow-sm inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Generated In 60 Seconds
            </div>
            <div className="mt-14">
              <HomeBuilder />
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="bg-white py-16">
        <div className="mx-auto grid w-[min(1080px,calc(100%-32px))] gap-5 md:grid-cols-3">
          {[
            ["AI site generation", "Start from a business name and short description."],
            ["Live editing", "Use chat, edit mode, visual selection, and settings panels."],
            ["Launch flow", "Move from preview to domain and publishing workflows."],
          ].map(([title, body]) => (
            <article key={title} className="rounded-lg border border-slate-200 p-5">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="border-t bg-slate-50 py-8 text-center text-sm text-slate-500">
        <Link href="/terms">Terms</Link>
        <span className="mx-3">/</span>
        <Link href="/privacy">Privacy</Link>
      </footer>
    </main>
  );
}
