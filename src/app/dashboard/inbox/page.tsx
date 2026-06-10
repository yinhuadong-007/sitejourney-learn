import { Mail } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function InboxPage() {
  const user = await requireUser();
  const messages = await prisma.inboxMessage.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Inbox</h1>
      {messages.map((message) => (
        <article key={message.id} className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-blue-700" />
            <div>
              <h2 className="font-semibold">{message.sender}</h2>
              <p className="text-sm text-slate-500">{message.type} · {message.email}</p>
            </div>
            {message.unread ? <span className="ml-auto rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">1 unread</span> : null}
          </div>
          <p className="mt-4 text-sm text-slate-600">{message.body}</p>
        </article>
      ))}
    </div>
  );
}
