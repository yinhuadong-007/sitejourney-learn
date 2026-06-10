import type { Plan } from "@prisma/client";
import { Check } from "lucide-react";
import { parseJson } from "@/lib/auth";

export function PricingTable({ plans }: { plans: Plan[] }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Choose your plan</h1>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.slug} className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-semibold">{plan.name}</h2>
            <p className="mt-3 text-3xl font-bold">{plan.price === 0 ? "Free" : `$${plan.price}/mo`}</p>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              {parseJson<string[]>(plan.features, []).map((feature) => (
                <li key={feature} className="flex gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  {feature}
                </li>
              ))}
            </ul>
            <button className="mt-6 h-9 w-full rounded-md border border-slate-200 bg-slate-50 text-sm font-semibold">
              {plan.slug === "free" ? "Current Plan" : "Get Started"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
