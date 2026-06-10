"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "./ui/button";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST" });
      if (!response.ok) {
        setError("Unable to create local session.");
        setLoading(false);
        return;
      }
      window.location.assign("/dashboard");
    } catch {
      setError("Unable to create local session.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="mx-auto flex min-h-screen w-[min(980px,calc(100%-32px))] items-center">
        <section className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl md:grid-cols-[1fr_1.1fr]">
          <div className="bg-slate-950 p-8 text-white">
            <h1 className="text-3xl font-semibold">SiteJourney</h1>
            <p className="mt-4 leading-7 text-slate-300">Local full-stack clone with fixed account session and product flows.</p>
          </div>
          <div className="p-8">
            <h2 className="text-2xl font-semibold">{mode === "login" ? "Log in" : "Create account"}</h2>
            <p className="mt-2 text-sm text-slate-500">Uses the captured account yinhuadong007@gmail.com.</p>
            <div className="mt-6 space-y-3">
              <input className="h-10 w-full rounded-md border px-3 text-sm" value="yinhuadong007@gmail.com" readOnly />
              <input className="h-10 w-full rounded-md border px-3 text-sm" value="local-password" readOnly type="password" />
            </div>
            {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
            <Button className="mt-6 w-full" variant="primary" disabled={loading} onClick={submit}>
              {loading ? "Creating session..." : mode === "login" ? "Log In" : "Sign Up"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
