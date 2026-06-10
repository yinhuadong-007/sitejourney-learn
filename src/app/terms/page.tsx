import { SimplePublicPage } from "@/components/public-pages";

export default function TermsPage() {
  return (
    <SimplePublicPage title="Terms of Service" eyebrow="Legal">
      <div className="space-y-4 leading-7 text-slate-700">
        <p>Last updated June 10, 2026.</p>
        <p>This local clone uses placeholder legal content while preserving the public route and document layout.</p>
      </div>
    </SimplePublicPage>
  );
}
