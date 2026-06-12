import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";
import { readSiteJourneySpecFile, renderSpecToFiles } from "@/lib/website-builder/json-render-site";

function assistantReply(message: string) {
  if (/translate|翻译|中文|ZH/i.test(message)) {
    return "I updated the homepage copy with a Chinese-language direction and saved a new history point.";
  }
  if (/hero|首页|home/i.test(message)) {
    return "The homepage section has been adjusted in the preview. Review it, then send the next focused edit.";
  }
  return "I can help with that. I applied a focused simulated edit and refreshed the preview.";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await readJsonBody<{ siteId?: string; message?: string }>(request);
  const siteId = body?.siteId;
  const message = body?.message;
  if (!siteId || !message) return NextResponse.json({ error: "Missing message payload" }, { status: 400 });
  const site = await prisma.site.findUnique({ where: { id: siteId }, include: { files: true, history: true } });
  if (!site || site.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const reply = assistantReply(message);
  const specFile = readSiteJourneySpecFile(site.files);
  const safeMessage = message.replaceAll("--", "").trim();

  const [userMessage, assistantMessage, history, updatedSite] = await prisma.$transaction([
    prisma.editorMessage.create({ data: { siteId, role: "user", content: message } }),
    prisma.editorMessage.create({ data: { siteId, role: "assistant", content: reply } }),
    prisma.siteHistory.create({ data: { siteId, version: site.history.length + 1, note: message, snapshot: "{}" } }),
    prisma.site.update({ where: { id: siteId }, data: { creditsUsed: { increment: 5 } } }),
  ]);

  let snapshot: Record<string, string>;

  if (specFile) {
    const nextSpec = {
      ...specFile,
      input: {
        ...specFile.input,
        description: `${specFile.input.description} ${safeMessage}`.trim(),
      },
    };
    const generatedFiles = await renderSpecToFiles(nextSpec);
    await prisma.$transaction(
      generatedFiles.map((file) =>
        prisma.siteFile.upsert({
          where: { siteId_path: { siteId, path: file.path } },
          create: { siteId, path: file.path, content: file.content },
          update: { content: file.content },
        }),
      ),
    );
    snapshot = Object.fromEntries(generatedFiles.map((file) => [file.path, file.content]));
  } else {
    const index = site.files.find((file) => file.path === "index.html");
    const updatedHtml = index?.content.replace("</body>", `\n<!-- Simulated edit: ${safeMessage} -->\n</body>`) ?? "";
    await prisma.siteFile.update({ where: { siteId_path: { siteId, path: "index.html" } }, data: { content: updatedHtml } });
    snapshot = { "index.html": updatedHtml };
  }

  const updatedHistory = await prisma.siteHistory.update({
    where: { id: history.id },
    data: { snapshot: JSON.stringify(snapshot) },
  });

  const files = await prisma.siteFile.findMany({ where: { siteId }, orderBy: { path: "asc" } });
  return NextResponse.json({
    userMessage: { ...userMessage, createdAt: userMessage.createdAt.toISOString() },
    assistantMessage: { ...assistantMessage, createdAt: assistantMessage.createdAt.toISOString() },
    history: { ...updatedHistory, createdAt: updatedHistory.createdAt.toISOString() },
    files: files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })),
    creditsUsed: updatedSite.creditsUsed,
  });
}
