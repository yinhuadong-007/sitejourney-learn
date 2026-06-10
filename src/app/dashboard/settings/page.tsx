import { requireUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <dl className="mt-6 space-y-4 text-sm">
        <div><dt className="text-slate-500">Email</dt><dd className="mt-1 font-medium">{user.email}</dd></div>
        <div><dt className="text-slate-500">Business name</dt><dd className="mt-1 font-medium">{user.businessName ?? "—"}</dd></div>
        <div><dt className="text-slate-500">Timezone</dt><dd className="mt-1 font-medium">{user.timezone}</dd></div>
      </dl>
      <button className="mt-6 h-9 rounded-md border border-slate-200 px-3 text-sm font-medium">Change password</button>
    </div>
  );
}
