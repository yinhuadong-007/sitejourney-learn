import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { WebsitesClient } from "@/components/websites-client";

export default async function WebsitesPage() {
  const user = await requireUser();
  const sites = await prisma.site.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      creditsUsed: true,
      creditsTotal: true,
    },
  });

  return (
    <WebsitesClient
      sites={sites.map((site) => ({
        ...site,
        createdAt: site.createdAt.toISOString(),
      }))}
    />
  );
}
