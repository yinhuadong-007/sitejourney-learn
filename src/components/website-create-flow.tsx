"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Upload, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

type Step = 0 | 1 | 2 | 3 | 4;

const websiteTypes = [
  { label: "Simple Page", value: "simple-page", badge: "Most popular" },
  { label: "Multi-Page", value: "multi-page" },
  { label: "Landing Page", value: "landing-page" },
] as const;

const colorChoices = [
  { label: "Let SiteJourney AI decide", value: "ai-decide", badge: "Recommended" },
  { label: "I'll choose my own", value: "custom" },
] as const;

const styleChoices = [
  { label: "Clean & Modern", value: "clean-modern" },
  { label: "Strong & Bold", value: "strong-bold" },
  { label: "Elegant & Refined", value: "elegant-refined" },
] as const;

const logoChoices = [
  { label: "AI generates it", value: "ai-generated" },
  { label: "Upload my own", value: "upload" },
] as const;

export function WebsiteCreateFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [websiteType, setWebsiteType] = useState("simple-page");
  const [colorChoice, setColorChoice] = useState("ai-decide");
  const [styleChoice, setStyleChoice] = useState("clean-modern");
  const [logoChoice, setLogoChoice] = useState("ai-generated");
  const [logoAsset, setLogoAsset] = useState<{ name: string; mime: string; size: number; dataUrl: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canStart = title.trim().length > 0 && description.trim().length > 0;
  const progressLabel = useMemo(() => (step <= 1 ? "Generated In 60 Seconds" : step <= 2 ? "Just a few more questions to go" : "Almost there"), [step]);

  if (!open) return null;

  function choose(nextStep: Step, apply: () => void) {
    apply();
    setStep(nextStep);
  }

  async function readLogo(file: File) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    setLogoAsset({ name: file.name, mime: file.type || "application/octet-stream", size: file.size, dataUrl });
  }

  async function createSite() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        websiteType,
        colorChoice,
        styleChoice,
        logoChoice,
        logoAsset: logoChoice === "upload" ? logoAsset : undefined,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Unable to create site.");
      setSubmitting(false);
      return;
    }
    router.push(`/site/${data.site.id}`);
  }

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-slate-950/35 backdrop-blur-sm">
      <section className="mountain-hero relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
        <div className="relative z-10 w-full max-w-[900px]">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/45 px-5 py-3 text-sm font-semibold text-slate-700 backdrop-blur">
            <Sparkles className="h-4 w-4" />
            {progressLabel}
          </div>
          <div className="rounded-lg border-2 border-sky-400 bg-sky-50/80 p-5 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between border-b border-sky-100 pb-4 text-sm font-semibold text-slate-500">
              <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4 text-blue-700" />SiteJourney AI</span>
              <button className="rounded-md px-2 py-1 hover:bg-white/60" type="button" onClick={onClose}>Close</button>
            </div>

            <div className="mt-4 rounded-lg bg-white p-5">
              {step === 0 ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-semibold text-slate-700" htmlFor="site-title">Business name</label>
                    <input id="site-title" className="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm" value={title} onChange={(event) => setTitle(event.target.value)} />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-slate-700" htmlFor="site-description">Describe your business</label>
                    <textarea id="site-description" className="mt-2 min-h-24 w-full resize-none rounded-md border border-slate-200 p-3 text-sm" value={description} onChange={(event) => setDescription(event.target.value)} />
                  </div>
                  <Button type="button" variant="primary" disabled={!canStart} onClick={() => setStep(1)}>
                    Start building
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              ) : null}

              {step === 1 ? (
                <Question title="What type of website do you want?" subtitle="Pick what you need - you can always change later.">
                  {websiteTypes.map((option) => (
                    <Choice key={option.value} label={option.label} badge={"badge" in option ? option.badge : undefined} selected={websiteType === option.value} onClick={() => choose(2, () => setWebsiteType(option.value))} />
                  ))}
                  <p className="mt-4 text-xs text-slate-400">Simple = one scrollable page · Multi-Page = separate pages with navigation · Landing = conversion-focused</p>
                </Question>
              ) : null}

              {step === 2 ? (
                <Question title="What colors do you want on your site?" subtitle="Just a few more questions to go">
                  {colorChoices.map((option) => (
                    <Choice key={option.value} label={option.label} badge={"badge" in option ? option.badge : undefined} selected={colorChoice === option.value} onClick={() => choose(3, () => setColorChoice(option.value))} />
                  ))}
                </Question>
              ) : null}

              {step === 3 ? (
                <Question title="What style feels right for your brand?">
                  {styleChoices.map((option) => (
                    <Choice key={option.value} label={option.label} selected={styleChoice === option.value} onClick={() => choose(4, () => setStyleChoice(option.value))} />
                  ))}
                  <button className="mt-3 text-xs font-medium text-blue-700 underline" type="button" onClick={() => choose(4, () => setStyleChoice("clean-modern"))}>Unsure? Let SiteJourney AI decide</button>
                </Question>
              ) : null}

              {step === 4 ? (
                <Question title="How about your logo?" subtitle="Almost there">
                  {logoChoices.map((option) => (
                    <Choice key={option.value} label={option.label} selected={logoChoice === option.value} onClick={() => setLogoChoice(option.value)} />
                  ))}
                  {logoChoice === "upload" ? (
                    <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
                      <Upload className="h-4 w-4" />
                      Browse files
                      <input className="sr-only" aria-label="Browse files" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readLogo(file); }} />
                    </label>
                  ) : null}
                  {logoAsset ? <p className="mt-3 text-xs text-slate-500">{logoAsset.name}</p> : null}
                  {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
                  <div className="mt-5">
                    <Button type="button" variant="primary" disabled={submitting || (logoChoice === "upload" && !logoAsset)} onClick={createSite}>
                      {submitting ? "Creating..." : "Create site"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Question>
              ) : null}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-sky-100 pt-4">
              <button type="button" aria-label="Previous question" className="rounded-md p-2 text-slate-400 hover:bg-white/70 hover:text-slate-700" onClick={() => setStep((value) => Math.max(0, value - 1) as Step)}>
                <ArrowLeft className="h-4 w-4" />
              </button>
              {step > 0 && step < 4 ? (
                <button type="button" className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-white/70" onClick={() => setStep((value) => Math.min(4, value + 1) as Step)}>
                  Skip question
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Question({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div>
      {subtitle ? <p className="text-sm font-semibold text-slate-400">{subtitle}</p> : null}
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function Choice({ label, badge, selected, onClick }: { label: string; badge?: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${selected ? "border-blue-700 bg-blue-50 text-blue-950" : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"}`}
      onClick={onClick}
    >
      {label}
      {badge ? <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">{badge}</span> : null}
    </button>
  );
}
