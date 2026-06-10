import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readJsonBody } from "@/lib/request";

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
  const index = site.files.find((file) => file.path === "index.html");
  const updatedHtml = index?.content.replace("</body>", `\n<!-- Simulated edit: ${message.replaceAll("--", "")} -->\n</body>`) ?? "";

  const [userMessage, assistantMessage, updatedFile, history, updatedSite] = await prisma.$transaction([
    prisma.editorMessage.create({ data: { siteId, role: "user", content: message } }),
    prisma.editorMessage.create({ data: { siteId, role: "assistant", content: reply } }),
    prisma.siteFile.update({ where: { siteId_path: { siteId, path: "index.html" } }, data: { content: updatedHtml } }),
    prisma.siteHistory.create({
      data: {
        siteId,
        version: site.history.length + 1,
        note: message,
        snapshot: JSON.stringify({ "index.html": updatedHtml }),
      },
    }),
    prisma.site.update({ where: { id: siteId }, data: { creditsUsed: { increment: 5 } } }),
  ]);

  const files = await prisma.siteFile.findMany({ where: { siteId }, orderBy: { path: "asc" } });
  return NextResponse.json({
    userMessage: { ...userMessage, createdAt: userMessage.createdAt.toISOString() },
    assistantMessage: { ...assistantMessage, createdAt: assistantMessage.createdAt.toISOString() },
    history: { ...history, createdAt: history.createdAt.toISOString() },
    files: files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })),
    updatedFile,
    creditsUsed: updatedSite.creditsUsed,
  });
}
