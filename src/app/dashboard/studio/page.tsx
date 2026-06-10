import { QrCode, Image, Presentation, Badge } from "lucide-react";

const cards = [
  ["QR Code Generator", QrCode, "Available"],
  ["Logo Generator", Image, "Coming Soon"],
  ["Business Card Generator", Badge, "Coming Soon"],
  ["PowerPoint Generator", Presentation, "Coming Soon"],
] as const;

export default function StudioPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">AI Business Studio</h1>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(([title, Icon, state]) => (
          <article key={title} className="rounded-lg border border-slate-200 bg-white p-5">
            <Icon className="h-6 w-6 text-blue-700" />
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{state}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
