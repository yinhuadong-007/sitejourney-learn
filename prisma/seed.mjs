import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

await prisma.$transaction(async (tx) => {
  await tx.session.deleteMany();
  await tx.integration.deleteMany();
  await tx.siteTable.deleteMany();
  await tx.siteHistory.deleteMany();
  await tx.mediaAsset.deleteMany();
  await tx.editorMessage.deleteMany();
  await tx.siteFile.deleteMany();
  await tx.inboxMessage.deleteMany();
  await tx.subscription.deleteMany();
  await tx.site.deleteMany();
  await tx.plan.deleteMany();
  await tx.user.deleteMany();

  const user = await tx.user.create({
    data: {
      email: "yinhuadong007@gmail.com",
      name: "yinhuadong007",
    },
  });

  const plans = await Promise.all([
    tx.plan.create({
      data: {
        slug: "free",
        name: "Free",
        price: 0,
        interval: "month",
        sortOrder: 1,
        features: JSON.stringify(["1 website", "100 AI credits/month", "AI editing", "Live preview", "AI site generation"]),
        limits: JSON.stringify({ websites: 1, publishable: false, codeEditor: false, share: false, transfer: false }),
      },
    }),
    tx.plan.create({
      data: {
        slug: "pro",
        name: "Pro",
        price: 19,
        interval: "month",
        sortOrder: 2,
        features: JSON.stringify(["5 websites", "Publish to web", "2000 AI credits/month", "Hosting included", "Custom domain"]),
        limits: JSON.stringify({ websites: 5, publishable: true, codeEditor: true, share: true, transfer: true }),
      },
    }),
    tx.plan.create({
      data: {
        slug: "super",
        name: "Super",
        price: 49,
        interval: "month",
        sortOrder: 3,
        features: JSON.stringify(["15 websites", "Publish to web", "3000 AI credits/month", "Priority editing", "Custom domain"]),
        limits: JSON.stringify({ websites: 15, publishable: true, codeEditor: true, share: true, transfer: true }),
      },
    }),
  ]);

  await tx.subscription.create({ data: { userId: user.id, planId: plans[0].id } });

  await tx.inboxMessage.create({
    data: {
      userId: user.id,
      sender: "SiteJourney",
      email: "yinhuadong007@gmail.com",
      type: "contact",
      subject: "contact",
      body: "A new SiteJourney contact message is ready to review.",
      unread: true,
      createdAt: new Date("2026-06-10T10:56:00+08:00"),
    },
  });
});

await prisma.$disconnect();
