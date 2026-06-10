import { Globe2 } from "lucide-react";

export default function DomainsPage() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-8 text-center">
      <Globe2 className="mx-auto h-10 w-10 text-blue-700" />
      <h1 className="mt-4 text-2xl font-semibold">Go live with your own domain</h1>
      <p className="mx-auto mt-3 max-w-xl text-slate-500">Upgrade to a paid plan to connect a custom domain or claim a free domain for your published website.</p>
    </section>
  );
}
