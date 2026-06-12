"use client";

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Upload, Sparkles, X } from "lucide-react";
import { Button } from "./ui/button";

type Step = 1 | 2 | 3 | 4 | 5 | 6;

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

export function HomeBuilder() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [started, setStarted] = useState(false);
  const [hasEnteredFlow, setHasEnteredFlow] = useState(false);

  const [step, setStep] = useState<Step>(1);
  const [websiteType, setWebsiteType] = useState("simple-page");
  const [colorChoice, setColorChoice] = useState("ai-decide");
  const [styleChoice, setStyleChoice] = useState("clean-modern");
  const [customColors, setCustomColors] = useState("");
  const [logoChoice, setLogoChoice] = useState("ai-generated");
  const [logoAsset, setLogoAsset] = useState<{ name: string; mime: string; size: number; dataUrl: string } | null>(null);
  const [photoChoice, setPhotoChoice] = useState<"skip" | "upload">("skip");
  const [photoAssets, setPhotoAssets] = useState<Array<{ id: string; name: string; mime: string; size: number; dataUrl: string }>>([]);
  const [contactChoice, setContactChoice] = useState<"skip" | "add">("skip");
  const [contactInfo, setContactInfo] = useState({ phone: "", email: "", address: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canStart = name.trim().length > 0 && description.trim().length > 0;
  const canContinueCustomColors = customColors.trim().length > 0;
  const canContinueLogoStep = logoChoice !== "upload" || Boolean(logoAsset);
  const hasContactInfo = contactInfo.phone.trim().length > 0 || contactInfo.email.trim().length > 0 || contactInfo.address.trim().length > 0;
  const canSubmitContactInfo = contactChoice !== "add" || hasContactInfo;

  function startFlow() {
    if (!canStart) return;
    setHasEnteredFlow(true);
    setStarted(true);
    setStep(1);
  }

  function choose(nextStep: Step, apply: () => void) {
    apply();
    setStep(nextStep);
  }

  function clearLogoAsset() {
    setLogoAsset(null);
  }

  function clearPhotoAsset(id: string) {
    setPhotoAssets((current) => current.filter((asset) => asset.id !== id));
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

  async function readPhotos(files: FileList | File[]) {
    const nextFiles = Array.from(files).slice(0, Math.max(0, 10 - photoAssets.length));
    const nextAssets = await Promise.all(
      nextFiles.map(
        (file) =>
          new Promise<{ id: string; name: string; mime: string; size: number; dataUrl: string }>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: globalThis.crypto?.randomUUID?.() ?? `${file.name}-${Date.now()}-${Math.random()}`,
                name: file.name,
                mime: file.type || "application/octet-stream",
                size: file.size,
                dataUrl: String(reader.result ?? ""),
              });
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          }),
      ),
    );
    if (nextAssets.length > 0) {
      setPhotoChoice("upload");
      setPhotoAssets((current) => [...current, ...nextAssets]);
    }
  }

  async function createSite() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: name,
        description,
        websiteType,
        colorChoice,
        customColors: colorChoice === "custom" ? customColors : undefined,
        styleChoice,
        logoChoice,
        logoAsset: logoChoice === "upload" ? logoAsset : undefined,
        photoChoice,
        photoAssets,
        contactChoice,
        contactInfo: contactChoice === "add" ? contactInfo : undefined,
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

  const cardClasses = "relative w-full rounded-[14px] border-2 bg-background/70 backdrop-blur-xl p-5 min-h-[280px] flex flex-col";

  return (
    <div className="w-full flex justify-center relative">
      <div className="w-full max-w-2xl">
        {started ? (
          <div id="home-builder" className="w-full">
            <div className={cardClasses} style={{ borderColor: "rgb(89, 182, 230)", boxShadow: "rgba(0, 55, 143, 0.45) 0px 4px 24px -2px, rgba(0, 43, 112, 0.2) 0px 8px 48px -4px" }}>
              <FlowHeader />

                {step === 1 ? (
                  <Question title="What type of website do you want?" subtitle="Pick what you need — you can always change later.">
                    {websiteTypes.map((option, index) => (
                      <Choice
                        key={option.value}
                        label={option.label}
                        badge={"badge" in option ? option.badge : undefined}
                        selected={websiteType === option.value}
                        delayMs={index * 90}
                        onClick={() => choose(2, () => setWebsiteType(option.value))}
                      />
                    ))}
                  </Question>
                ) : null}

                {step === 2 ? (
                  <div className="flex-1 flex min-h-0 flex-col items-start rounded-lg border border-border/50 bg-white p-3 space-y-3 text-left">
                    <div className="w-full animate-slide-in-left text-left">
                      <p className="text-sm text-foreground">What style feels right for your brand?</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {styleChoices.map((option, index) => (
                        <Choice
                          key={option.value}
                          label={option.label}
                          selected={styleChoice === option.value}
                          tone="chip"
                          delayMs={index * 120}
                          onClick={() => choose(3, () => setStyleChoice(option.value))}
                        />
                      ))}
                      <button
                        className="ml-1 text-xs text-muted-foreground underline hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
                        type="button"
                        onClick={() => choose(3, () => setStyleChoice("clean-modern"))}
                      >
                        Unsure? Let SiteJourney AI decide
                      </button>
                    </div>
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="flex-1 flex min-h-0 flex-col items-start rounded-lg border border-slate-200/70 bg-white p-3 space-y-3 text-left">
                    <div className="w-full animate-slide-in-left text-left">
                      <p className="text-sm text-muted-foreground">Just a few more questions to go</p>
                      <p className="text-sm text-foreground">What colors do you want on your site?</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {colorChoices.map((option, index) => (
                        <Choice
                          key={option.value}
                          label={option.label}
                          badge={"badge" in option ? option.badge : undefined}
                          selected={colorChoice === option.value}
                          tone="chip"
                          delayMs={index * 120}
                          onClick={() => {
                            setColorChoice(option.value);
                            if (option.value !== "custom") {
                              setStep(4);
                            }
                          }}
                        />
                      ))}
                    </div>
                    {colorChoice === "custom" ? (
                      <div className="animate-wizard-fade-in flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Navy blue and gold"
                          className="flex-1 rounded-full border border-border/40 bg-white px-3 py-1.5 text-sm transition-colors focus:border-primary/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          value={customColors}
                          onChange={(event) => setCustomColors(event.target.value)}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {step === 4 ? (
                  <div className="flex-1 flex min-h-0 flex-col items-start rounded-lg border border-slate-200/70 bg-white px-3 pb-3 pt-2 space-y-2 relative text-left">
                    <div className="w-full animate-slide-in-left text-left">
                      <p className="text-[11px] text-muted-foreground/60">Almost there</p>
                      <p className="text-sm text-foreground">How about your logo?</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {logoChoices.map((option, index) => (
                        <Choice
                          key={option.value}
                          label={option.label}
                          selected={logoChoice === option.value}
                          tone="chip"
                          delayMs={index * 120}
                          onClick={() => setLogoChoice(option.value)}
                        />
                      ))}
                    </div>
                    {logoChoice === "upload" ? (
                      <div className="animate-wizard-fade-in space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground bg-muted/30 hover:bg-muted/50 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            <Upload className="h-3.5 w-3.5" />
                            Browse files
                            <input className="hidden" aria-label="Browse files" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readLogo(file); }} />
                          </label>
                        </div>
                        {logoAsset ? (
                          <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-2 py-1.5">
                            <div className="h-4 w-4 overflow-hidden rounded-sm border border-border/50 bg-white">
                              <img src={logoAsset.dataUrl} alt="" className="h-full w-full object-cover" />
                            </div>
                            <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground/70">{logoAsset.name}</p>
                            <button
                              type="button"
                              className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
                              aria-label="Remove uploaded logo"
                              onClick={clearLogoAsset}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {step === 5 ? (
                  <div className="flex-1 flex min-h-0 flex-col items-start rounded-lg border border-border/50 bg-white px-3 pb-3 pt-2 space-y-2 relative text-left">
                    <div className="w-full animate-slide-in-left text-left">
                      <p className="text-[11px] text-muted-foreground/60">Just one more question after this</p>
                      <p className="text-sm text-foreground">Got any photos of your business?</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Choice
                        label="Not right now"
                        selected={photoChoice === "skip"}
                        tone="chip"
                        delayMs={0}
                        onClick={() => setPhotoChoice("skip")}
                      />
                      <Choice
                        label="Upload photos"
                        selected={photoChoice === "upload"}
                        tone="chip"
                        delayMs={120}
                        onClick={() => setPhotoChoice("upload")}
                      />
                    </div>
                    {photoChoice === "upload" ? (
                      <div className="animate-wizard-fade-in space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-lg bg-muted/30 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50">
                            <Upload className="h-3.5 w-3.5" />
                            Browse files
                            <input className="hidden" aria-label="Browse photos" type="file" accept="image/*" multiple onChange={(event) => { const files = event.target.files; if (files && files.length > 0) void readPhotos(files); }} />
                          </label>
                        </div>
                        {photoAssets.map((asset) => (
                          <div key={asset.id} className="flex items-center gap-2 rounded-lg bg-muted/20 px-2 py-1.5">
                            <div className="h-4 w-4 overflow-hidden rounded-sm border border-border/50 bg-white">
                              <img src={asset.dataUrl} alt="" className="h-full w-full object-cover" />
                            </div>
                            <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground/70">{asset.name}</p>
                            <button
                              type="button"
                              className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
                              aria-label={`Remove ${asset.name}`}
                              onClick={() => clearPhotoAsset(asset.id)}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        {photoAssets.length > 0 ? <p className="text-xs text-muted-foreground/60">{photoAssets.length}/10 photos</p> : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {step === 6 ? (
                  <div className="flex-1 flex min-h-0 flex-col items-start rounded-lg border border-border/50 bg-white px-3 pb-3 pt-2 space-y-2 relative text-left">
                    <div className="w-full animate-slide-in-left text-left">
                      <p className="text-[11px] text-muted-foreground/60">Last question</p>
                      <p className="text-sm text-foreground">Last one! Any contact info for your site?</p>
                      <p className="text-sm text-muted-foreground">Phone, email, address.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Choice
                        label="Not right now"
                        selected={contactChoice === "skip"}
                        tone="chip"
                        delayMs={0}
                        onClick={() => setContactChoice("skip")}
                      />
                      <Choice
                        label="Add my info"
                        selected={contactChoice === "add"}
                        tone="chip"
                        delayMs={120}
                        onClick={() => setContactChoice("add")}
                      />
                    </div>
                    {contactChoice === "add" ? (
                      <div className="animate-wizard-fade-in space-y-2">
                        <input
                          type="text"
                          placeholder="Phone"
                          className="w-full rounded-full border border-border/40 bg-white px-3 py-1.5 text-sm transition-colors focus:border-primary/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          value={contactInfo.phone}
                          onChange={(event) => setContactInfo((current) => ({ ...current, phone: event.target.value }))}
                        />
                        <input
                          type="email"
                          placeholder="Email"
                          className="w-full rounded-full border border-border/40 bg-white px-3 py-1.5 text-sm transition-colors focus:border-primary/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          value={contactInfo.email}
                          onChange={(event) => setContactInfo((current) => ({ ...current, email: event.target.value }))}
                        />
                        <input
                          type="text"
                          placeholder="Address"
                          className="w-full rounded-full border border-border/40 bg-white px-3 py-1.5 text-sm transition-colors focus:border-primary/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          value={contactInfo.address}
                          onChange={(event) => setContactInfo((current) => ({ ...current, address: event.target.value }))}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

              <div className="mt-5 flex items-center justify-between border-t border-sky-100 pt-4">
                <button
                  type="button"
                  aria-label="Previous question"
                  className="rounded-md p-2 text-slate-400 hover:bg-white/70 hover:text-slate-700"
                  onClick={() => {
                    if (step === 1) {
                      setStarted(false);
                      return;
                    }
                    setStep((value) => Math.max(1, value - 1) as Step);
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                {step === 3 && colorChoice === "custom" ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-white/70"
                      onClick={() => setStep(4)}
                    >
                      Skip question
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={!canContinueCustomColors}
                      className="bg-sky-500 text-white hover:bg-sky-400 hover:opacity-90"
                      onClick={() => setStep(4)}
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                ) : step === 4 ? (
                  <Button
                    type="button"
                    variant="primary"
                    disabled={!canContinueLogoStep}
                    className="bg-sky-500 text-white hover:bg-sky-400 hover:opacity-90"
                    onClick={() => setStep(5)}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : step === 5 ? (
                  <Button
                    type="button"
                    variant="primary"
                    disabled={submitting}
                    className="bg-sky-500 text-white hover:bg-sky-400 hover:opacity-90"
                    onClick={() => setStep(6)}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : step === 6 ? (
                  <Button
                    type="button"
                    variant="primary"
                    disabled={submitting || !canSubmitContactInfo}
                    className="bg-sky-500 text-white hover:bg-sky-400 hover:opacity-90"
                    onClick={createSite}
                  >
                    <Sparkles className="h-4 w-4" />
                    Finish building
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-white/70"
                    onClick={() => setStep((value) => Math.min(6, value + 1) as Step)}
                  >
                    Skip question
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <form
            id="home-builder"
            className={`relative w-full rounded-[14px] border-2 bg-background/70 backdrop-blur-xl p-5 min-h-[280px] flex flex-col${hasEnteredFlow ? "" : " animate-hero-card-in"}`}
            style={{ borderColor: "rgb(89, 182, 230)", boxShadow: "rgba(0, 55, 143, 0.45) 0px 4px 24px -2px, rgba(0, 43, 112, 0.2) 0px 8px 48px -4px" }}
            onSubmit={(event) => {
              event.preventDefault();
              startFlow();
            }}
          >
            <div className="flex-1 min-h-0 flex flex-col transition-opacity duration-200 ease-in-out opacity-100">
              <div className="flex-1 flex flex-col min-h-0 space-y-3">
                <div>
                  <input
                    className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                    placeholder="Business name"
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div className="flex-1 flex flex-col min-h-0">
                  <textarea
                    className="min-h-[100px] flex-1 resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary/50 focus:outline-none transition-colors"
                    placeholder="Describe your business..."
                    maxLength={2000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex-shrink-0 border-t border-border/40 pt-3 flex items-center justify-end">
              <Button
                type="submit"
                variant={canStart ? "primary" : "ghost"}
                disabled={!canStart}
                className={
                  canStart
                    ? "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-lg transition-all hover:opacity-90 hover:brightness-110 animate-button-pulsate"
                    : "text-slate-500"
                }
                style={canStart ? { background: "linear-gradient(135deg, rgb(89, 182, 230), rgb(74, 159, 212))" } : undefined}
              >
                <Sparkles className="h-4 w-4" />
                Start building
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function FlowHeader() {
  return (
    <div className="flex items-center justify-between border-b border-sky-100 pb-4 text-sm font-semibold text-slate-500">
      <span className="inline-flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-blue-700" />
        SiteJourney AI
      </span>
    </div>
  );
}

function Question({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-start rounded-lg border border-border/50 bg-white p-3 space-y-3 text-left">
      <div className="w-full animate-slide-in-left text-left">
        <p className="text-sm text-foreground">{title}</p>
        {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
      <div className="flex w-full flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Choice({
  label,
  badge,
  selected,
  delayMs = 0,
  tone = "default",
  onClick,
}: {
  label: string;
  badge?: string;
  selected: boolean;
  delayMs?: number;
  tone?: "default" | "chip";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={
        tone === "chip"
          ? `animate-chip-in inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors cursor-pointer ${selected ? "border-primary bg-primary/10 text-foreground" : "border-border text-foreground bg-white hover:bg-muted/30"}`
          : `animate-chip-in inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors cursor-pointer ${selected ? "border-primary bg-primary/10 text-foreground" : "border-border text-foreground bg-white hover:bg-muted/30"}`
      }
      style={{ "--fade-delay": `${delayMs}ms` } as CSSProperties}
      onClick={onClick}
    >
      {label}
      {badge ? <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">{badge}</span> : null}
    </button>
  );
}
