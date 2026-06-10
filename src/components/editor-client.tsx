"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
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

type SelectedElement = {
  tagName: string;
  depth: number;
  label: string;
  text: string;
  rect: { top: number; left: number; width: number; height: number };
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

const highlightPalette = ["#38bdf8", "#34d399", "#f59e0b", "#a78bfa", "#f472b6", "#f97316"];

function getElementDepth(element: Element) {
  let depth = 0;
  let current = element.parentElement;
  while (current && current.tagName !== "BODY") {
    if (current.tagName !== "HTML") depth += 1;
    current = current.parentElement;
  }
  return depth;
}

function getElementLabel(element: Element) {
  const tag = element.tagName.toLowerCase();
  const id = (element as HTMLElement).id ? `#${(element as HTMLElement).id}` : "";
  return `${tag}${id}`;
}

function getDepthColor(depth: number) {
  return highlightPalette[depth % highlightPalette.length];
}

function getVisibleText(element: Element) {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function EditorClient({ site, userPlan, userEmail }: { site: SitePayload; userPlan: string; userEmail: string }) {
  const [currentSite, setCurrentSite] = useState(site);
  const [plan, setPlan] = useState(userPlan);
  const [modal, setModal] = useState<ModalName>(null);
  const [editMode, setEditMode] = useState(false);
  const [previewOnly, setPreviewOnly] = useState(false);
  const [devicePreview, setDevicePreview] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const inspectorCleanupRef = useRef<(() => void) | null>(null);
  const selectedElementRef = useRef<HTMLElement | null>(null);
  const hoveredElementRef = useRef<HTMLElement | null>(null);
  const [activeFile, setActiveFile] = useState(site.files[0]?.path ?? "index.html");
  const [fileDraft, setFileDraft] = useState(site.files.find((file) => file.path === activeFile)?.content ?? "");
  const [sidebarPrompt, setSidebarPrompt] = useState("");
  const [conversationCollapsed, setConversationCollapsed] = useState(true);
  const [inspectorPrompt, setInspectorPrompt] = useState("");
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [settingsDraft, setSettingsDraft] = useState({ title: site.title, description: site.description, faviconUrl: site.faviconUrl ?? "" });
  const [seoBoosted, setSeoBoosted] = useState(false);
  const [integrationDraft, setIntegrationDraft] = useState(Object.fromEntries(site.integrations.map((item) => [item.provider, item.value])));

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setEditMode(false);
        setSelectedElement(null);
        setInspectorPrompt("");
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (!editMode) {
      inspectorCleanupRef.current?.();
      inspectorCleanupRef.current = null;
      selectedElementRef.current = null;
      setSelectedElement(null);
      setInspectorPrompt("");
    }
  }, [editMode]);

  useEffect(() => {
    if (editMode) {
      setConversationCollapsed(true);
    }
  }, [editMode]);

  function positionSelectedElement(target: HTMLElement) {
    const rect = target.getBoundingClientRect();
    const depth = getElementDepth(target);
    setSelectedElement({
      tagName: target.tagName.toLowerCase(),
      depth,
      label: getElementLabel(target),
      text: getVisibleText(target),
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  }

  function removeElementHighlight(element: HTMLElement | null, attribute: "data-sitejourney-hover" | "data-sitejourney-selected") {
    if (!element) return;
    element.removeAttribute(attribute);
    element.style.removeProperty("--sitejourney-highlight");
  }

  function clearHoverHighlight() {
    if (hoveredElementRef.current && hoveredElementRef.current !== selectedElementRef.current) {
      removeElementHighlight(hoveredElementRef.current, "data-sitejourney-hover");
    }
    hoveredElementRef.current = null;
  }

  function setHoverHighlight(target: HTMLElement) {
    if (target === selectedElementRef.current) return;
    if (hoveredElementRef.current && hoveredElementRef.current !== target && hoveredElementRef.current !== selectedElementRef.current) {
      removeElementHighlight(hoveredElementRef.current, "data-sitejourney-hover");
    }
    hoveredElementRef.current = target;
    target.setAttribute("data-sitejourney-hover", "true");
    target.style.setProperty("--sitejourney-highlight", getDepthColor(getElementDepth(target)));
  }

  function selectInspectableElement(target: HTMLElement) {
    removeElementHighlight(selectedElementRef.current, "data-sitejourney-selected");
    selectedElementRef.current = target;
    target.setAttribute("data-sitejourney-selected", "true");
    target.style.setProperty("--sitejourney-highlight", "#ef4444");
    positionSelectedElement(target);
    setInspectorPrompt((current) => current || `Refine the selected ${getElementLabel(target)} area.`);
  }

  function resolveInspectableTarget(clientX: number, clientY: number) {
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc) return null;

    const frameRect = frame.getBoundingClientRect();
    const x = clientX - frameRect.left;
    const y = clientY - frameRect.top;
    if (x < 0 || y < 0 || x > frameRect.width || y > frameRect.height) return null;

    const directNode = doc.elementFromPoint(x, y);
    const directTarget = directNode && directNode.nodeType === Node.ELEMENT_NODE ? (directNode as Element).closest("body *") as HTMLElement | null : null;
    if (directTarget && !["HTML", "HEAD", "BODY", "SCRIPT", "STYLE", "META", "LINK"].includes(directTarget.tagName)) {
      return directTarget;
    }

    const candidates = Array.from(doc.querySelectorAll("body *"))
      .filter((node) => node.nodeType === Node.ELEMENT_NODE)
      .map((node) => node as HTMLElement)
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      })
      .sort((a, b) => {
        const depthDiff = getElementDepth(b) - getElementDepth(a);
        if (depthDiff !== 0) return depthDiff;
        const areaA = a.getBoundingClientRect().width * a.getBoundingClientRect().height;
        const areaB = b.getBoundingClientRect().width * b.getBoundingClientRect().height;
        return areaA - areaB;
      });

    return candidates[0] ?? null;
  }

  function clearInspectorState() {
    clearHoverHighlight();
    removeElementHighlight(selectedElementRef.current, "data-sitejourney-selected");
    inspectorCleanupRef.current?.();
    inspectorCleanupRef.current = null;
    selectedElementRef.current = null;
    hoveredElementRef.current = null;
    setSelectedElement(null);
    setInspectorPrompt("");
  }

  function attachInspector() {
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc || !editMode) return;

    inspectorCleanupRef.current?.();

    const style = doc.createElement("style");
    style.dataset.sitejourney = "inspector";
    style.textContent = `
      html[data-sitejourney-editing="true"] [data-sitejourney-hover="true"] {
        outline: 2px solid var(--sitejourney-highlight, #38bdf8) !important;
        outline-offset: 3px !important;
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--sitejourney-highlight, #38bdf8) 30%, transparent) !important;
      }
      html[data-sitejourney-editing="true"] [data-sitejourney-selected="true"] {
        outline: 3px solid #ef4444 !important;
        outline-offset: 4px !important;
        box-shadow: 0 0 0 3px color-mix(in srgb, #ef4444 24%, transparent) !important;
      }
    `;
    doc.head?.appendChild(style);
    doc.documentElement.setAttribute("data-sitejourney-editing", "true");

    inspectorCleanupRef.current = () => {
      clearHoverHighlight();
      removeElementHighlight(selectedElementRef.current, "data-sitejourney-selected");
      doc.documentElement.removeAttribute("data-sitejourney-editing");
      style.remove();
    };
  }

  useEffect(() => {
    if (!editMode) return;
    attachInspector();
    return () => {
      inspectorCleanupRef.current?.();
      inspectorCleanupRef.current = null;
    };
  }, [editMode, refreshKey]);

  function handleEditSurfaceMove(event: ReactMouseEvent<HTMLDivElement>) {
    const target = resolveInspectableTarget(event.clientX, event.clientY);
    if (!target) {
      clearHoverHighlight();
      return;
    }
    setHoverHighlight(target);
  }

  function handleEditSurfaceLeave() {
    clearHoverHighlight();
  }

  function handleEditSurfacePointerDown(event: ReactMouseEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    const clientX = event.clientX;
    const clientY = event.clientY;
    window.requestAnimationFrame(() => {
      const target = resolveInspectableTarget(clientX, clientY);
      if (!target) return;
      selectInspectableElement(target);
    });
  }

  const inspectorCardWidth = 320;
  const inspectorCardHeight = 188;
  const inspectorCardLeft = selectedElement
    ? Math.min(
        Math.max(selectedElement.rect.left + selectedElement.rect.width / 2 - inspectorCardWidth / 2, 16),
        Math.max(16, selectedElement.rect.left + selectedElement.rect.width - inspectorCardWidth - 12),
      )
    : 0;
  const inspectorCardTop = selectedElement
    ? selectedElement.rect.top > inspectorCardHeight + 40
      ? Math.max(16, selectedElement.rect.top - inspectorCardHeight - 12)
      : selectedElement.rect.top + selectedElement.rect.height + 12
    : 0;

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

  async function submitMessage(message: string) {
    if (!message.trim()) return;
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

  async function sendSidebarMessage() {
    if (!sidebarPrompt.trim()) return;
    const message = sidebarPrompt;
    setSidebarPrompt("");
    await submitMessage(message);
  }

  async function sendInspectorMessage() {
    if (!inspectorPrompt.trim()) return;
    const message = inspectorPrompt;
    setInspectorPrompt("");
    await submitMessage(message);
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

  const devicePreviewStyles = {
    desktop: "w-full",
    tablet: "mx-auto w-[min(920px,100%)] rounded-b-lg shadow-[0_16px_48px_rgba(15,23,42,0.22)]",
    mobile: "mx-auto w-[min(420px,100%)] rounded-b-lg shadow-[0_16px_48px_rgba(15,23,42,0.22)]",
  } as const;
  const previewFrameClass = editMode ? devicePreviewStyles[devicePreview] : "w-full";

  return (
    <main className={`relative min-h-screen bg-slate-950 text-slate-100 ${previewOnly ? "overflow-hidden" : ""}`}>
      <header className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="font-semibold">SiteJourney</Link>
          {!previewOnly ? (
            <Button
              variant={editMode ? "primary" : "secondary"}
              onClick={() => {
                const next = !editMode;
                setEditMode(next);
                setPreviewOnly(false);
                if (!next) clearInspectorState();
              }}
            >
              <Wand2 className="h-4 w-4" />
              {editMode ? "Exit Edit Mode" : "Edit Mode"}
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {editMode ? (
            <>
              <Button onClick={() => setModal("tools")}><Settings className="h-4 w-4" />Tools</Button>
              <DeviceButtons value={devicePreview} onChange={setDevicePreview} />
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button title="Preview" onClick={() => setPreviewOnly(true)}><Monitor className="h-4 w-4" /></Button>
              <Button title="Site History" onClick={() => setModal("history")}><History className="h-4 w-4" /></Button>
              <Button variant="primary" onClick={() => setModal("launch")}><Rocket className="h-4 w-4" />Launch Website</Button>
            </>
          ) : previewOnly ? (
            <>
              <DeviceButtons value={devicePreview} onChange={setDevicePreview} />
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button onClick={() => setPreviewOnly(false)}>Exit Preview</Button>
            </>
          ) : (
            <>
              <Button onClick={() => setModal("tools")}><Settings className="h-4 w-4" />Tools</Button>
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button title="Preview" onClick={() => setPreviewOnly(true)}><Monitor className="h-4 w-4" /></Button>
              <Button title="Site History" onClick={() => setModal("history")}><History className="h-4 w-4" /></Button>
              <Button variant="primary" onClick={() => setModal("launch")}><Rocket className="h-4 w-4" />Launch Website</Button>
            </>
          )}
        </div>
      </header>

      {editMode && !selectedElement ? (
        <div className="fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          Click on any element to select it · Press ESC to cancel
        </div>
      ) : null}

      <section className={previewOnly ? "h-[calc(100vh-56px)]" : editMode ? "relative h-[calc(100vh-56px)] overflow-hidden bg-slate-950" : "grid h-[calc(100vh-56px)] grid-cols-[440px_1fr]"}>
        {!previewOnly && !editMode ? (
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
              <textarea className="min-h-24 w-full resize-none rounded-md border border-slate-700 bg-slate-950 p-3 text-sm" placeholder="Describe what you want to build..." value={sidebarPrompt} onChange={(event) => setSidebarPrompt(event.target.value)} />
              <div className="mt-3 flex items-center justify-between">
                <Button onClick={() => setEditMode(true)}><Wand2 className="h-4 w-4" />Visual Editor</Button>
                <Button variant="primary" onClick={sendSidebarMessage}><Send className="h-4 w-4" />Send</Button>
              </div>
            </div>
          </aside>
        ) : null}

        <section className={previewOnly ? "relative h-full bg-white" : editMode ? "relative flex h-full justify-center overflow-hidden bg-slate-100" : "relative bg-white"}>
          <div className={previewFrameClass}>
          {editMode && selectedElement ? (
            <div
              className="pointer-events-none absolute z-20 rounded-2xl border border-red-500/60 bg-red-500/10 shadow-[0_0_0_1px_rgba(239,68,68,0.18)]"
              style={{
                left: `${Math.max(8, selectedElement.rect.left - 4)}px`,
                top: `${Math.max(8, selectedElement.rect.top - 4)}px`,
                width: `${Math.max(16, selectedElement.rect.width + 8)}px`,
                height: `${Math.max(16, selectedElement.rect.height + 8)}px`,
              }}
            />
          ) : null}
          <iframe
            key={refreshKey}
            ref={iframeRef}
            title="Sandpack Preview"
            className="h-full w-full bg-white"
            srcDoc={html}
            onLoad={() => {
              if (editMode) attachInspector();
            }}
          />
          {editMode ? (
            <div
              className="absolute inset-0 z-20 cursor-crosshair"
              onMouseMove={handleEditSurfaceMove}
              onMouseLeave={handleEditSurfaceLeave}
              onMouseDown={handleEditSurfacePointerDown}
              onPointerDown={handleEditSurfacePointerDown}
            />
          ) : null}
          {editMode && selectedElement ? (
            <div
              className="absolute z-30 w-[320px] rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl"
              style={{
                left: `${inspectorCardLeft}px`,
                top: `${inspectorCardTop}px`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <Wand2 className="h-4 w-4 text-blue-600" />
                    Editing this area..
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">{`</> ${selectedElement.tagName}`}</span>
                    <span className="text-xs text-slate-500">{selectedElement.label}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  onClick={() => {
                    removeElementHighlight(selectedElementRef.current, "data-sitejourney-selected");
                    clearHoverHighlight();
                    selectedElementRef.current = null;
                    setSelectedElement(null);
                    setInspectorPrompt("");
                  }}
                  aria-label="Close element editor"
                >
                  ×
                </button>
              </div>
              <textarea
                className="mt-3 min-h-16 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400"
                placeholder="Describe your edit..."
                value={inspectorPrompt}
                onChange={(event) => setInspectorPrompt(event.target.value)}
              />
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button
                  variant="primary"
                  onClick={sendInspectorMessage}
                  disabled={!inspectorPrompt.trim()}
                >
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </div>
              {selectedElement.text ? <p className="mt-3 line-clamp-2 text-xs text-slate-500">Text: {selectedElement.text}</p> : null}
            </div>
          ) : null}
          </div>
        </section>

        {editMode ? (
          <aside className="pointer-events-none absolute inset-y-0 left-0 z-20 flex h-full items-stretch">
            <div
              className={`pointer-events-auto flex h-full flex-col overflow-hidden border-r border-slate-700 bg-slate-950/95 shadow-[0_24px_80px_rgba(15,23,42,0.45)] backdrop-blur transition-[width] duration-300 ease-out ${
                conversationCollapsed ? "w-14" : "w-[min(420px,calc(100vw-16px))]"
              }`}
            >
              {conversationCollapsed ? (
                <button
                  type="button"
                  className="flex h-full w-full flex-col items-center justify-center gap-3 border-r border-slate-800/80 bg-slate-950/90 text-slate-300 transition hover:bg-slate-900 hover:text-white"
                  onClick={() => setConversationCollapsed(false)}
                  aria-label="Open conversation drawer"
                >
                  <ChevronRight className="h-5 w-5" />
                  <span className="origin-center -rotate-90 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.35em]">
                    Conversation
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-100">
                    {currentSite.editorMessages.length}
                  </span>
                </button>
              ) : (
                <>
                  <div className="border-b border-slate-800 px-4 py-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{creditsRemaining} credits remaining</span>
                      <span>
                        {currentSite.creditsUsed} / {currentSite.creditsTotal} credits
                      </span>
                    </div>
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">Conversation</p>
                        <p className="text-xs text-slate-400">Messages sent from the editor stay synced here.</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="ghost"
                          className="h-8 px-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                          onClick={() => setConversationCollapsed(true)}
                          aria-label="Collapse conversation drawer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="secondary" onClick={() => setEditMode(false)}>
                          <Wand2 className="h-4 w-4" />
                          Exit Edit Mode
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
                    {currentSite.editorMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`rounded-xl px-3 py-2 text-sm leading-6 ${
                          message.role === "user" ? "ml-8 bg-blue-600 text-white" : "mr-6 bg-slate-800 text-slate-100"
                        }`}
                      >
                        {message.content}
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-800 p-4">
                    <textarea
                      className="min-h-20 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-blue-500"
                      placeholder="Describe a broader edit for the site..."
                      value={sidebarPrompt}
                      onChange={(event) => setSidebarPrompt(event.target.value)}
                    />
                    <div className="mt-3 flex items-center justify-end gap-2">
                      <Button variant="primary" onClick={sendSidebarMessage}>
                        <Send className="h-4 w-4" />
                        Send
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </aside>
        ) : null}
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

function DeviceButtons({
  value,
  onChange,
}: {
  value: "desktop" | "tablet" | "mobile";
  onChange: (value: "desktop" | "tablet" | "mobile") => void;
}) {
  const devices = [
    ["desktop", "Desktop preview", Laptop],
    ["tablet", "Tablet preview", Tablet],
    ["mobile", "Mobile preview", Smartphone],
  ] as const;

  return (
    <div className="flex rounded-md border border-slate-700 bg-slate-950 p-0.5">
      {devices.map(([key, label, Icon]) => (
        <button
          key={key}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded p-2 transition ${
            value === key ? "bg-slate-100 text-slate-950 shadow-sm" : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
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
