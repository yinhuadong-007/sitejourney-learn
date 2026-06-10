import { SimplePublicPage } from "@/components/public-pages";

export default function PrivacyPage() {
  return (
    <SimplePublicPage title="Privacy Policy" eyebrow="Legal">
      <div className="space-y-4 leading-7 text-slate-700">
        <p>Last updated June 10, 2026.</p>
        <p>This local clone keeps the route and reading experience available without connecting to external tracking services.</p>
      </div>
    </SimplePublicPage>
  );
}
