"use client";

import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

export function HomeBuilder() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <form
      className={`mx-auto mt-8 w-[min(680px,100%)] rounded-lg border-2 border-sky-300 bg-white/75 p-4 text-left shadow-2xl backdrop-blur transition ${focused ? "scale-[1.01]" : ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        window.location.href = "/login";
      }}
    >
      <input
        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
        placeholder="Business name"
        value={name}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => setName(event.target.value)}
      />
      <textarea
        className="mt-3 min-h-28 w-full resize-none rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
        placeholder="Describe your business..."
        value={description}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
        <span className="max-w-[52%] truncate rounded-full border bg-white/70 px-3 py-1 text-xs font-medium text-slate-500">
          {name || "Ready to build a website"}
        </span>
        <Button type="submit" variant="ghost" className="text-slate-500">
          <Sparkles className="h-4 w-4" />
          Start building
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
