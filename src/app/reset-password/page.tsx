import { SimplePublicPage } from "@/components/public-pages";

export default function ResetPasswordPage() {
  return (
    <SimplePublicPage title="Link Expired" eyebrow="Reset password">
      <p className="text-slate-700">The password reset link is no longer valid. Return to login to create a fresh local session.</p>
    </SimplePublicPage>
  );
}
