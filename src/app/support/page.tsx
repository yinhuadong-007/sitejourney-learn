import { SimplePublicPage } from "@/components/public-pages";

export default function SupportPage() {
  return (
    <SimplePublicPage title="How can we help?" eyebrow="Support">
      <div className="space-y-4 text-slate-700">
        <p>Email support is available at <strong>support@sitejourney.ai</strong>.</p>
        <p>Response time is presented as within 24 hours in the captured product flow.</p>
      </div>
    </SimplePublicPage>
  );
}
