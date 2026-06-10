import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { EditorClient } from "@/components/editor-client";

export default async function SiteEditorPage({ params }: { params: Promise<{ siteId: string }> }) {
  const user = await requireUser();
  const { siteId } = await params;
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    include: {
      files: { orderBy: { path: "asc" } },
      editorMessages: { orderBy: { createdAt: "asc" } },
      mediaAssets: { orderBy: { createdAt: "desc" } },
      history: { orderBy: { version: "desc" } },
      integrations: true,
      tables: true,
    },
  });
  if (!site || site.userId !== user.id) notFound();

  return (
    <EditorClient
      site={{
        ...site,
        createdAt: site.createdAt.toISOString(),
        updatedAt: site.updatedAt.toISOString(),
        files: site.files.map((file) => ({ ...file, updatedAt: file.updatedAt.toISOString() })),
        editorMessages: site.editorMessages.map((message) => ({ ...message, createdAt: message.createdAt.toISOString() })),
        mediaAssets: site.mediaAssets.map((asset) => ({ ...asset, createdAt: asset.createdAt.toISOString() })),
        history: site.history.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
        integrations: site.integrations.map((item) => ({ ...item, updatedAt: item.updatedAt.toISOString() })),
        tables: site.tables.map((table) => ({ ...table, createdAt: table.createdAt.toISOString() })),
      }}
      userPlan={user.subscription?.plan.slug ?? "free"}
      userEmail={user.email}
    />
  );
}
