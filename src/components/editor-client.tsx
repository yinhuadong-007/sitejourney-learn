"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  Code2,
  Database,
  Globe2,
  History,
  ImageIcon,
  Laptop,
  Monitor,
  RefreshCcw,
  Rocket,
  SearchCheck,
  Send,
  Settings,
  Share2,
  Smartphone,
  Tablet,
  Wand2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Modal } from "./ui/modal";

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false });

type SitePayload = {
  id: string;
  title: string;
  description: string;
  faviconUrl: string | null;
  createdAt: string;
  updatedAt: string;
  creditsUsed: number;
  creditsTotal: number;
  files: { id: string; path: string; content: string; updatedAt: string }[];
  editorMessages: { id: string; role: string; content: string; createdAt: string }[];
  mediaAssets: { id: string; name: string; mime: string; size: number; dataUrl: string; createdAt: string }[];
  history: { id: string; version: number; note: string; snapshot: string; createdAt: string }[];
  integrations: { id: string; provider: string; value: string; updatedAt: string }[];
  tables: { id: string; name: string; rowsJson: string; createdAt: string }[];
};

type ModalName =
  | "tools"
  | "media"
  | "code"
  | "settings"
  | "share"
  | "transfer"
  | "database"
  | "seo"
  | "integrations"
  | "history"
  | "launch"
  | "upgrade"
  | null;

export function EditorClient({ site, userPlan, userEmail }: { site: SitePayload; userPlan: string; userEmail: string }) {
  const [currentSite, setCurrentSite] = useState(site);
  const [plan, setPlan] = useState(userPlan);
  const [modal, setModal] = useState<ModalName>(null);
  const [editMode, setEditMode] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [previewOnly, setPreviewOnly] = useState(false);
  const [activeFile, setActiveFile] = useState(site.files[0]?.path ?? "index.html");
  const [fileDraft, setFileDraft] = useState(site.files.find((file) => file.path === activeFile)?.content ?? "");
  const [prompt, setPrompt] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [settingsDraft, setSettingsDraft] = useState({ title: site.title, description: site.description, faviconUrl: site.faviconUrl ?? "" });
  const [seoBoosted, setSeoBoosted] = useState(false);
  const [integrationDraft, setIntegrationDraft] = useState(Object.fromEntries(site.integrations.map((item) => [item.provider, item.value])));

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelecting(false);
        setEditMode(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const creditsRemaining = currentSite.creditsTotal - currentSite.creditsUsed;
  const html = currentSite.files.find((file) => file.path === "index.html")?.content ?? "<main>No preview</main>";
  const canUsePaidTools = plan !== "free";

  function openTool(name: Exclude<ModalName, null>) {
    if (["code", "share", "transfer"].includes(name) && !canUsePaidTools) {
      setModal("upgrade");
      return;
    }
    if (name === "code") {
      const file = currentSite.files.find((item) => item.path === activeFile) ?? currentSite.files[0];
      if (file) {
        setActiveFile(file.path);
        setFileDraft(file.content);
      }
    }
    setModal(name);
  }

  async function switchPlan(nextPlan: string) {
    const response = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: nextPlan }),
    });
    if (response.ok) setPlan(nextPlan);
  }

  async function sendMessage() {
    if (!prompt.trim()) return;
    const message = prompt;
    setPrompt("");
    const response = await fetch("/api/editor/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId: currentSite.id, message }),
    });
    const data = await response.json();
    setCurrentSite((prev) => ({
      ...prev,
      creditsUsed: data.creditsUsed,
      editorMessages: [...prev.editorMessages, data.userMessage, data.assistantMessage],
      history: data.history ? [data.history, ...prev.history] : prev.history,
      files: data.files ?? prev.files,
    }));
    setRefreshKey((value) => value + 1);
  }

  async function saveSiteSettings() {
    const response = await fetch(`/api/sites/${currentSite.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "settings", ...settingsDraft }),
    });
    const data = await response.json();
    setCurrentSite((prev) => ({ ...prev, ...data.site }));
    setModal(null);
  }

  async function saveFile() {
    const response = await fetch(`/api/sites/${currentSite.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "file", path: activeFile, content: fileDraft }),
    });
    if (!response.ok) return;
    const data = await response.json();
    setCurrentSite((prev) => ({ ...prev, files: data.files }));
    const saved = data.files.find((file: { path: string; content: string }) => file.path === activeFile);
    if (saved) setFileDraft(saved.content);
    setRefreshKey((value) => value + 1);
  }

  async function revertHistory(historyId: string) {
    const response = await fetch(`/api/sites/${currentSite.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revert", historyId }),
    });
    const data = await response.json();
    setCurrentSite((prev) => ({ ...prev, files: data.files }));
    setRefreshKey((value) => value + 1);
    setModal(null);
  }

  async function uploadMedia(file: File) {
    const reader = new FileReader();
    reader.onload = async () => {
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: currentSite.id, name: file.name, mime: file.type, size: file.size, dataUrl: reader.result }),
      });
      const data = await response.json();
      setCurrentSite((prev) => ({ ...prev, mediaAssets: [data.asset, ...prev.mediaAssets] }));
    };
    reader.readAsDataURL(file);
  }

  async function saveIntegration(provider: string) {
    await fetch("/api/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId: currentSite.id, provider, value: integrationDraft[provider] ?? "" }),
    });
  }

  const tools = [
    ["Media", ImageIcon, "media"],
    ["Code", Code2, "code"],
    ["Site Settings", Settings, "settings"],
    ["Share", Share2, "share"],
    ["Transfer", ArrowRight, "transfer"],
    ["Database", Database, "database"],
    ["SEO Boost", SearchCheck, "seo"],
    ["Integrations", Globe2, "integrations"],
  ] as const;

  return (
    <main className={`min-h-screen bg-slate-950 text-slate-100 ${previewOnly ? "overflow-hidden" : ""}`}>
      <header className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="font-semibold">SiteJourney</Link>
          {!previewOnly ? (
            <Button variant={editMode ? "primary" : "secondary"} onClick={() => { setEditMode(!editMode); setSelecting(!editMode); }}>
              <Wand2 className="h-4 w-4" />
              {editMode ? "Exit Edit Mode" : "Edit Mode"}
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {!previewOnly ? (
            <>
              <Button onClick={() => setModal("tools")}><Settings className="h-4 w-4" />Tools</Button>
              <DeviceButtons />
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button title="Preview" onClick={() => setPreviewOnly(true)}><Monitor className="h-4 w-4" /></Button>
              <Button title="Site History" onClick={() => setModal("history")}><History className="h-4 w-4" /></Button>
              <Button variant="primary" onClick={() => setModal("launch")}><Rocket className="h-4 w-4" />Launch Website</Button>
            </>
          ) : (
            <>
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button onClick={() => setPreviewOnly(false)}>Exit Preview</Button>
            </>
          )}
        </div>
      </header>

      {selecting ? (
        <div className="fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-full bg-green-600 px-4 py-2 text-sm shadow-lg">
          Click on any element to select it · Press ESC to cancel
        </div>
      ) : null}

      <section className={previewOnly ? "h-[calc(100vh-56px)]" : "grid h-[calc(100vh-56px)] grid-cols-[440px_1fr]"}>
        {!previewOnly ? (
          <aside className="flex min-h-0 flex-col border-r border-slate-800 bg-slate-900">
            <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4">
              {currentSite.editorMessages.map((message) => (
                <div key={message.id} className={`rounded-lg p-3 text-sm ${message.role === "user" ? "ml-12 bg-blue-600 text-white" : "mr-8 bg-slate-800 text-slate-200"}`}>
                  {message.content}
                </div>
              ))}
            </div>
            <div className="border-t border-slate-800 p-4">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                <span>{creditsRemaining} credits remaining</span>
                <span>{currentSite.creditsUsed} / {currentSite.creditsTotal} credits</span>
              </div>
              <textarea className="min-h-24 w-full resize-none rounded-md border border-slate-700 bg-slate-950 p-3 text-sm" placeholder="Describe what you want to build..." value={prompt} onChange={(event) => setPrompt(event.target.value)} />
              <div className="mt-3 flex items-center justify-between">
                <Button onClick={() => setSelecting(true)}><Wand2 className="h-4 w-4" />{selecting ? "Selecting... (ESC)" : "Visual Editor"}</Button>
                <Button variant="primary" onClick={sendMessage}><Send className="h-4 w-4" />Send</Button>
              </div>
            </div>
          </aside>
        ) : null}

        <section className="relative bg-white">
          {selecting ? <div className="absolute inset-x-0 top-0 z-10 bg-green-600/90 py-2 text-center text-sm text-white">Element selected: hero headline</div> : null}
          <iframe key={refreshKey} title="Sandpack Preview" className="h-full w-full bg-white" srcDoc={html} />
        </section>
      </section>

      <Modal open={modal === "tools"} onOpenChange={() => setModal(null)} title="Tools">
        <div className="grid gap-2">
          {tools.map(([label, Icon, name]) => (
            <button key={label} className="flex items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100" onClick={() => openTool(name)}>
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </Modal>

      <MediaModal open={modal === "media"} close={() => setModal(null)} assets={currentSite.mediaAssets} uploadMedia={uploadMedia} />
      <CodeModal open={modal === "code"} close={() => setModal(null)} files={currentSite.files} activeFile={activeFile} setActiveFile={(path) => { setActiveFile(path); setFileDraft(currentSite.files.find((file) => file.path === path)?.content ?? ""); }} fileDraft={fileDraft} setFileDraft={setFileDraft} saveFile={saveFile} />
      <SiteSettingsModal open={modal === "settings"} close={() => setModal(null)} draft={settingsDraft} setDraft={setSettingsDraft} save={saveSiteSettings} />
      <DatabaseModal open={modal === "database"} close={() => setModal(null)} tables={currentSite.tables} />
      <SeoModal open={modal === "seo"} close={() => setModal(null)} boosted={seoBoosted} setBoosted={setSeoBoosted} />
      <IntegrationsModal open={modal === "integrations"} close={() => setModal(null)} draft={integrationDraft} setDraft={setIntegrationDraft} saveIntegration={saveIntegration} />
      <HistoryModal open={modal === "history"} close={() => setModal(null)} history={currentSite.history} revert={revertHistory} />
      <LaunchModal open={modal === "launch"} close={() => setModal(null)} />
      <UpgradeModal open={modal === "upgrade"} close={() => setModal(null)} switchPlan={switchPlan} email={userEmail} />
      <Modal open={modal === "share"} onOpenChange={() => setModal(null)} title="Share"><p className="text-sm text-slate-600">Share link generated for collaborators.</p></Modal>
      <Modal open={modal === "transfer"} onOpenChange={() => setModal(null)} title="Transfer"><p className="text-sm text-slate-600">Transfer invitation prepared for another owner.</p></Modal>
    </main>
  );
}

function DeviceButtons() {
  const devices = [
    ["Desktop preview", Laptop],
    ["Tablet preview", Tablet],
    ["Mobile preview", Smartphone],
  ] as const;

  return (
    <div className="flex rounded-md border border-slate-700">
      {devices.map(([label, Icon]) => (
        <button key={label} type="button" title={label} aria-label={label} className="p-2 text-slate-300 hover:bg-slate-800">
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
}

function MediaModal({ open, close, assets, uploadMedia }: { open: boolean; close: () => void; assets: SitePayload["mediaAssets"]; uploadMedia: (file: File) => void }) {
  return (
    <Modal open={open} onOpenChange={close} title="Media">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{assets.length} / 50 photos</span>
        <input type="file" accept="image/jpeg,image/png,image/gif,image/svg+xml,image/webp" multiple onChange={(event) => [...(event.target.files ?? [])].forEach(uploadMedia)} />
      </div>
      {assets.length === 0 ? <p className="mt-8 rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">No media yet</p> : <div className="mt-5 grid gap-3 md:grid-cols-3">{assets.map((asset) => <img key={asset.id} src={asset.dataUrl} alt={asset.name} className="aspect-video rounded-md object-cover" />)}</div>}
    </Modal>
  );
}

function CodeModal(props: { open: boolean; close: () => void; files: SitePayload["files"]; activeFile: string; setActiveFile: (path: string) => void; fileDraft: string; setFileDraft: (value: string) => void; saveFile: () => void }) {
  return (
    <Modal open={props.open} onOpenChange={props.close} title="Code" className="w-[min(1080px,calc(100vw-32px))]">
      <div className="grid h-[620px] grid-cols-[220px_1fr] overflow-hidden rounded-lg border">
        <aside className="border-r bg-slate-50 p-3">
          {props.files.map((file) => <button key={file.path} className={`block w-full rounded px-2 py-2 text-left text-sm ${props.activeFile === file.path ? "bg-slate-900 text-white" : "hover:bg-slate-200"}`} onClick={() => props.setActiveFile(file.path)}>{file.path}</button>)}
        </aside>
        <div className="min-w-0">
          <Monaco height="560px" language={props.activeFile.endsWith(".js") ? "javascript" : props.activeFile.endsWith(".css") ? "css" : "html"} value={props.fileDraft} onChange={(value) => { if (typeof value === "string") props.setFileDraft(value); }} />
          <div className="flex justify-end border-t p-3"><Button variant="primary" onClick={props.saveFile}>Save file</Button></div>
        </div>
      </div>
    </Modal>
  );
}

function SiteSettingsModal({ open, close, draft, setDraft, save }: { open: boolean; close: () => void; draft: { title: string; description: string; faviconUrl: string }; setDraft: (draft: { title: string; description: string; faviconUrl: string }) => void; save: () => void }) {
  return (
    <Modal open={open} onOpenChange={close} title="Site Settings" description="Update site title, meta description, favicon and publish to refresh live site.">
      <div className="space-y-3">
        <input className="h-10 w-full rounded-md border px-3 text-sm" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
        <textarea className="min-h-24 w-full rounded-md border p-3 text-sm" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
        <input className="h-10 w-full rounded-md border px-3 text-sm" placeholder="Favicon URL" value={draft.faviconUrl} onChange={(event) => setDraft({ ...draft, faviconUrl: event.target.value })} />
        <Button variant="primary" onClick={save}>Save settings</Button>
      </div>
    </Modal>
  );
}

function rowCount(rowsJson: string) {
  try {
    const rows = JSON.parse(rowsJson);
    return Array.isArray(rows) ? rows.length : 0;
  } catch {
    return 0;
  }
}

function DatabaseModal({ open, close, tables }: { open: boolean; close: () => void; tables: SitePayload["tables"] }) {
  return <Modal open={open} onOpenChange={close} title="Site Database" description="Manage data collections for this site."><div className="mb-3 text-sm text-slate-500">{tables.length} table</div>{tables.map((table) => <div key={table.id} className="rounded-md border p-3"><strong>{table.name}</strong><span className="ml-2 text-sm text-slate-500">{rowCount(table.rowsJson)} rows</span></div>)}<Button className="mt-4">New Table</Button></Modal>;
}

function SeoModal({ open, close, boosted, setBoosted }: { open: boolean; close: () => void; boosted: boolean; setBoosted: (value: boolean) => void }) {
  const items = boosted ? ["Meta description added", "H1 tag confirmed", "Alt text improved", "Semantic structure improved"] : ["Missing meta description", "No H1 tag found", "Images missing alt text", "Could improve semantic structure"];
  return <Modal open={open} onOpenChange={close} title="SEO Boost" description={boosted ? "Optimization complete" : "Audit Complete"}><div className="space-y-2">{items.map((item) => <div key={item} className="rounded-md border p-3 text-sm">{item}</div>)}</div><Button className="mt-4" variant="primary" onClick={() => setBoosted(true)}>Boost SEO</Button></Modal>;
}

function IntegrationsModal(props: { open: boolean; close: () => void; draft: Record<string, string>; setDraft: (draft: Record<string, string>) => void; saveIntegration: (provider: string) => void }) {
  const fields = [["googleAnalytics", "Google Analytics", "G-XXXXXXXXXX"], ["googleReviews", "Google Reviews", "https://maps.google.com/maps/place/..."], ["yelpReviews", "Yelp Reviews", "https://www.yelp.com/biz/your-business"]];
  return <Modal open={props.open} onOpenChange={props.close} title="Integrations" description="Connect third-party services to your published website."><div className="space-y-4">{fields.map(([key, label, placeholder]) => <div key={key} className="rounded-md border p-3"><label className="text-sm font-semibold">{label}</label><div className="mt-2 flex gap-2"><input className="h-9 flex-1 rounded-md border px-3 text-sm" placeholder={placeholder} value={props.draft[key] ?? ""} onChange={(event) => props.setDraft({ ...props.draft, [key]: event.target.value })} /><Button onClick={() => props.saveIntegration(key)}>Save</Button></div></div>)}<div className="grid gap-2 md:grid-cols-3">{["Mailchimp", "Stripe", "HubSpot", "Calendly", "Zapier"].map((item) => <div key={item} className="rounded-md bg-slate-100 p-3 text-sm text-slate-500">{item} · Coming Soon</div>)}</div></div></Modal>;
}

function HistoryModal({ open, close, history, revert }: { open: boolean; close: () => void; history: SitePayload["history"]; revert: (id: string) => void }) {
  return <Modal open={open} onOpenChange={close} title="Edit History" description="Undo changes to go back to an earlier state">{history.map((item) => <div key={item.id} className="mb-3 rounded-md border p-3"><div className="flex items-center gap-2"><Clock className="h-4 w-4" /><strong>v{item.version}</strong><span className="text-sm text-slate-500">{new Date(item.createdAt).toLocaleString()}</span></div><p className="mt-2 text-sm">{item.note}</p><Button className="mt-3" onClick={() => revert(item.id)}>Undo this change</Button></div>)}</Modal>;
}

function LaunchModal({ open, close }: { open: boolean; close: () => void }) {
  return <Modal open={open} onOpenChange={close} title="Launch Your Website" description="Choose how you'd like to get your site online"><div className="grid gap-3 md:grid-cols-2"><button className="rounded-lg border p-5 text-left hover:border-blue-300"><strong>Claim Free Domain</strong><p className="mt-2 text-sm text-slate-500">Search & register a new domain</p></button><button className="rounded-lg border p-5 text-left hover:border-blue-300"><strong>Connect Domain</strong><p className="mt-2 text-sm text-slate-500">Use a domain you already own</p></button></div></Modal>;
}

function UpgradeModal({ open, close, switchPlan, email }: { open: boolean; close: () => void; switchPlan: (plan: string) => Promise<void>; email: string }) {
  return <Modal open={open} onOpenChange={close} title="Choose your plan" description={`Start free and scale as you grow · ${email}`}><div className="grid gap-3 md:grid-cols-3">{[["free", "Free", "Current Plan"], ["pro", "Pro", "$19/mo"], ["super", "Super", "$49/mo"]].map(([slug, name, price]) => <article key={slug} className="rounded-lg border p-4"><h3 className="font-semibold">{name}</h3><p className="mt-2 text-2xl font-bold">{price}</p><Button className="mt-4 w-full" onClick={async () => { await switchPlan(slug); close(); }}>{slug === "free" ? "Current Plan" : "Get Started"}</Button></article>)}</div></Modal>;
}
