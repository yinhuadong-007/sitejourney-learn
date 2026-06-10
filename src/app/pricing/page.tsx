import { Check } from "lucide-react";
import { SimplePublicPage } from "@/components/public-pages";
import { prisma } from "@/lib/db";
import { parseJson } from "@/lib/auth";

export default async function PricingPage() {
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <SimplePublicPage title="Choose your plan" eyebrow="Pricing">
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.slug} className="rounded-lg border border-slate-200 p-5">
            <h2 className="text-xl font-semibold">{plan.name}</h2>
            <p className="mt-3 text-3xl font-bold">{plan.price === 0 ? "Free" : `$${plan.price}/mo`}</p>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              {parseJson<string[]>(plan.features, []).map((feature) => (
                <li className="flex gap-2" key={feature}>
                  <Check className="h-4 w-4 text-green-600" />
                  {feature}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </SimplePublicPage>
  );
}
