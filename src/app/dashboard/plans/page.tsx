import { PricingTable } from "@/components/pricing-table";
import { prisma } from "@/lib/db";

export default async function PlansPage() {
  const plans = await prisma.plan.findMany({ orderBy: { sortOrder: "asc" } });
  return <PricingTable plans={plans} />;
}
