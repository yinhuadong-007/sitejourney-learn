import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const siteId = "4bb4ce57-46fa-4de5-98d1-8b826e87c36a";

const homeHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DongHua</title>
  <style>
    body{margin:0;font-family:Inter,Arial,sans-serif;background:#f7f5ef;color:#1e293b}
    header{display:flex;justify-content:space-between;align-items:center;padding:24px 8vw;background:#111827;color:white}
    nav{display:flex;gap:20px;font-size:14px}
    .hero{min-height:560px;display:grid;place-items:center;padding:60px 8vw;background:linear-gradient(135deg,#0f172a,#14532d)}
    .panel{max-width:900px;color:white}
    h1{font-size:72px;line-height:1;margin:0 0 20px}
    p{font-size:20px;line-height:1.7;max-width:680px}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:48px 8vw}
    article{background:white;border:1px solid #e5e7eb;border-radius:10px;padding:24px}
  </style>
</head>
<body>
  <header><strong>DongHua</strong><nav><span>Systems</span><span>Infrastructure</span><span>Contact</span></nav></header>
  <section class="hero"><div class="panel"><h1>Engineering the impossible.</h1><p>Next-generation industrial systems, reactive infrastructure, and kinetic architecture for ambitious teams.</p></div></section>
  <section class="grid"><article><h2>Reactive</h2><p>Adaptive operating environments.</p></article><article><h2>Kinetic</h2><p>Motion-led spatial systems.</p></article><article><h2>Industrial</h2><p>Reliable manufacturing intelligence.</p></article></section>
</body>
</html>`;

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

  await tx.site.create({
    data: {
      id: siteId,
      title: "DongHua",
      prompt: "Engineering business website for DongHua",
      description: "DongHua: Engineering the impossible. Next-generation industrial systems, reactive infrastructure, and kinetic architecture.",
      userId: user.id,
      files: {
        create: [
          { path: "index.html", content: homeHtml },
          { path: "styles.css", content: "/* SiteJourney generated style entry. */\n:root{color-scheme:light}" },
          { path: "script.js", content: "console.log('DongHua site ready');" },
        ],
      },
      editorMessages: {
        create: [
          { role: "assistant", content: "I've reviewed the code for the language switching feature. Would you like me to help you implement this text translation functionality?" },
          { role: "user", content: "需要" },
          { role: "assistant", content: "Hmm, that doesn't look like a complete request! Could you describe what you'd like to change on your site?" },
          { role: "user", content: "从翻译所有文本开始" },
          { role: "assistant", content: "To get started, which section of your site would you like to translate first?" },
          { role: "user", content: "翻译首页" },
          { role: "assistant", content: "That edit took a bit too long to process. You can try sending the same message again, or break it into smaller steps." },
        ],
      },
      history: {
        create: [
          { version: 1, note: "增加一个多语言功能", snapshot: JSON.stringify({ "index.html": homeHtml }) },
        ],
      },
      integrations: {
        create: [
          { provider: "googleAnalytics", value: "" },
          { provider: "googleReviews", value: "" },
          { provider: "yelpReviews", value: "" },
        ],
      },
      tables: { create: [{ name: "users", rowsJson: "[]" }] },
    },
  });

  await tx.inboxMessage.create({
    data: {
      userId: user.id,
      sender: "DongHua",
      email: "yinhuadong007@gmail.com",
      type: "contact",
      subject: "contact",
      body: "yinhuadong-007 sent a new contact message.",
      unread: true,
      createdAt: new Date("2026-06-10T10:56:00+08:00"),
    },
  });
});

await prisma.$disconnect();
