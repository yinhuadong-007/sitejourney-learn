"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Code2,
  Database,
  Eye,
  Globe2,
  History,
  ImageIcon,
  Monitor,
  PanelLeft,
  RefreshCcw,
  Rocket,
  SearchCheck,
  Send,
  SendHorizontal,
  Settings,
  Share2,
  Smartphone,
  Tablet,
  Sparkles,
  Trash2,
  UserCircle,
  X,
  Wand2,
} from "lucide-react";
import { getIndexHtml, renderPreviewDocument } from "@/lib/site-preview";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Modal } from "./ui/modal";

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false });
const hiddenSourceFiles = new Set<string>();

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
  mediaAssets: { id: string; name: string; mime: string; size: number; url?: string | null; dataUrl?: string | null; createdAt: string }[];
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

type SelectedElement = {
  selector: string;
  tagName: string;
  depth: number;
  label: string;
  text: string;
  rect: { top: number; left: number; width: number; height: number };
};

type DevicePreview = "desktop" | "tablet" | "mobile";
type PreviewRoute = string;
type ToolbarMenu = "device" | "route" | null;
type PreviewRouteOption = {
  label: string;
  value: PreviewRoute;
};

const deviceOptions = [
  { label: "Desktop", ariaLabel: "Desktop preview", value: "desktop", Icon: Monitor },
  { label: "Tablet", ariaLabel: "Tablet preview", value: "tablet", Icon: Tablet },
  { label: "Mobile", ariaLabel: "Mobile preview", value: "mobile", Icon: Smartphone },
] as const;

export function EditorClient({ site, userPlan, userEmail }: { site: SitePayload; userPlan: string; userEmail: string }) {
  const [currentSite, setCurrentSite] = useState(site);
  const [plan, setPlan] = useState(userPlan);
  const [modal, setModal] = useState<ModalName>(null);
  const [editMode, setEditMode] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
  const [selectedTextDraft, setSelectedTextDraft] = useState("");
  const [previewOnly, setPreviewOnly] = useState(false);
  const [devicePreview, setDevicePreview] = useState<DevicePreview>("desktop");
  const [previewRoute, setPreviewRoute] = useState<PreviewRoute>("/");
  const [openToolbarMenu, setOpenToolbarMenu] = useState<ToolbarMenu>(null);
  const [activeFile, setActiveFile] = useState(site.files[0]?.path ?? "index.html");
  const [fileDraft, setFileDraft] = useState(site.files.find((file) => file.path === activeFile)?.content ?? "");
  const [prompt, setPrompt] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [settingsDraft, setSettingsDraft] = useState({ title: site.title, description: site.description, faviconUrl: site.faviconUrl ?? "" });
  const [seoBoosted, setSeoBoosted] = useState(false);
  const [integrationDraft, setIntegrationDraft] = useState(Object.fromEntries(site.integrations.map((item) => [item.provider, item.value])));
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewScrollerRef = useRef<HTMLDivElement>(null);
  const inspectorCleanupRef = useRef<(() => void) | null>(null);
  const selectedElementRef = useRef<HTMLElement | null>(null);
  const hoveredElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelecting(false);
        setSelectedElement(null);
        setOpenToolbarMenu(null);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const creditsRemaining = currentSite.creditsTotal - currentSite.creditsUsed;
  const html = getIndexHtml(currentSite.files);
  const previewHtml = renderPreviewDocument(currentSite.files, previewRoute);
  const canUsePaidTools = plan !== "free";
  const routeOptions = getPreviewRoutes(html);

  useEffect(() => {
    if (routeOptions.length === 0) {
      if (previewRoute !== "/") setPreviewRoute("/");
      return;
    }
    if (!routeOptions.some((route) => route.value === previewRoute)) {
      setPreviewRoute(routeOptions[0].value);
    }
  }, [previewRoute, routeOptions]);

  useEffect(() => {
    function handlePreviewMessage(event: MessageEvent) {
      const data = event.data as { type?: string; route?: unknown } | null;
      if (!data || data.type !== "sitejourney:navigate") return;
      if (typeof data.route !== "string" || !data.route.startsWith("/")) return;
      setPreviewRoute(data.route as PreviewRoute);
    }

    window.addEventListener("message", handlePreviewMessage);
    return () => window.removeEventListener("message", handlePreviewMessage);
  }, []);

  function positionSelectedElement(target: HTMLElement) {
    const rect = target.getBoundingClientRect();
    const iframeRect = iframeRef.current?.getBoundingClientRect();
    const topOffset = iframeRect?.top ?? 0;
    const leftOffset = iframeRect?.left ?? 0;
    const depth = getElementDepth(target);
    setSelectedElement({
      selector: getElementSelector(target),
      tagName: target.tagName.toLowerCase(),
      depth,
      label: getElementLabel(target),
      text: getVisibleText(target),
      rect: {
        top: topOffset + rect.top,
        left: leftOffset + rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  }

  function clearInspectorState() {
    inspectorCleanupRef.current?.();
    inspectorCleanupRef.current = null;
    selectedElementRef.current = null;
    hoveredElementRef.current = null;
    setSelectedElement(null);
    setSelectedTextDraft("");
    setSelecting(false);
  }

  const attachPreviewHandlers = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const inspectorDoc = doc;

    inspectorCleanupRef.current?.();
    inspectorCleanupRef.current = null;
    selectedElementRef.current = null;
    hoveredElementRef.current = null;

    const view = inspectorDoc.defaultView;
    if (!view || !inspectorDoc.head || !inspectorDoc.body) return;
    const inspectorView = view;

    function handleRouteLinkClick(anchor: HTMLAnchorElement, event: MouseEvent) {
      const href = anchor.getAttribute("href");
      if (!href) return false;

      if (href.startsWith("#") && href.length > 1) {
        event.preventDefault();
        event.stopPropagation();
        const target = resolveAnchorTarget(inspectorDoc, href.slice(1));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        try {
          inspectorDoc.defaultView?.history.replaceState(null, "", href);
        } catch {
          // Ignore history update failures in iframe preview.
        }
        return true;
      }

      if (href.startsWith("/")) {
        event.preventDefault();
        event.stopPropagation();
        setPreviewRoute(href as PreviewRoute);
        return true;
      }

      return false;
    }

    const handleRouteClick = (event: MouseEvent) => {
      const rawTarget = event.target;
      const target = rawTarget instanceof inspectorView.HTMLElement
        ? rawTarget
        : rawTarget instanceof inspectorView.Node && rawTarget.parentElement instanceof inspectorView.HTMLElement
          ? rawTarget.parentElement
          : null;
      if (!target) return;
      const anchor = target.closest("a[href]");
      if (anchor instanceof inspectorView.HTMLAnchorElement && handleRouteLinkClick(anchor, event)) {
        return;
      }
    };

    inspectorDoc.addEventListener("click", handleRouteClick, true);

    if (!editMode) {
      inspectorCleanupRef.current = () => {
        inspectorDoc.removeEventListener("click", handleRouteClick, true);
      };
      return;
    }

    const style = inspectorDoc.createElement("style");
    style.dataset.sitejourney = "inspector";
    style.textContent = `
      html[data-sitejourney-editing="true"] [data-sitejourney-hover="true"] {
        outline: 2px solid var(--sitejourney-highlight, #38bdf8) !important;
        outline-offset: 3px !important;
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--sitejourney-highlight, #38bdf8) 30%, transparent) !important;
      }
      html[data-sitejourney-editing="true"] [data-sitejourney-selected="true"] {
        outline: 3px solid #22c55e !important;
        outline-offset: 4px !important;
        box-shadow: 0 0 0 3px color-mix(in srgb, #22c55e 24%, transparent) !important;
      }
    `;
    inspectorDoc.head.appendChild(style);
    inspectorDoc.documentElement.setAttribute("data-sitejourney-editing", "true");

    if (selectedElement) {
      const selected = inspectorDoc.querySelector(selectedElement.selector);
      if (selected instanceof inspectorView.HTMLElement) {
        selectedElementRef.current = selected;
        selected.setAttribute("data-sitejourney-selected", "true");
        selected.style.setProperty("--sitejourney-highlight", "#22c55e");
        positionSelectedElement(selected);
      }
    }

    function clearSelectedHighlight() {
      if (!selectedElementRef.current) return;
      selectedElementRef.current.removeAttribute("data-sitejourney-selected");
      selectedElementRef.current.removeAttribute("data-sitejourney-hover");
      selectedElementRef.current.style.removeProperty("--sitejourney-highlight");
      selectedElementRef.current = null;
    }

    function clearHoverHighlight() {
      if (hoveredElementRef.current) {
        hoveredElementRef.current.removeAttribute("data-sitejourney-hover");
        hoveredElementRef.current.style.removeProperty("--sitejourney-highlight");
      }
      hoveredElementRef.current = null;
    }

    function setHoverHighlight(target: HTMLElement) {
      if (target === selectedElementRef.current) {
        clearHoverHighlight();
        return;
      }
      if (hoveredElementRef.current && hoveredElementRef.current !== target && hoveredElementRef.current !== selectedElementRef.current) {
        hoveredElementRef.current.removeAttribute("data-sitejourney-hover");
        hoveredElementRef.current.style.removeProperty("--sitejourney-highlight");
      }
      hoveredElementRef.current = target;
      target.setAttribute("data-sitejourney-hover", "true");
      target.style.setProperty("--sitejourney-highlight", getDepthColor(getElementDepth(target)));
    }

    function selectInspectableElement(target: HTMLElement) {
      clearHoverHighlight();
      clearSelectedHighlight();
      selectedElementRef.current = target;
      target.setAttribute("data-sitejourney-selected", "true");
      target.style.setProperty("--sitejourney-highlight", "#22c55e");
      positionSelectedElement(target);
      setSelectedTextDraft(getVisibleText(target));
      setSelecting(false);
    }

    function syncSelectedElementPosition() {
      if (selectedElementRef.current) {
        positionSelectedElement(selectedElementRef.current);
      }
    }

    function resolveInspectableTarget(clientX: number, clientY: number) {
      const elements = inspectorDoc.elementsFromPoint(clientX, clientY);
      for (const element of elements) {
        if (!(element instanceof inspectorView.HTMLElement)) continue;
        const tagName = element.tagName.toLowerCase();
        if (tagName === "html" || tagName === "body") continue;
        return element;
      }
      return null;
    }

    const handleMouseMove = (event: MouseEvent) => {
      const target = resolveInspectableTarget(event.clientX, event.clientY);
      if (!target) {
        clearHoverHighlight();
        return;
      }
      setHoverHighlight(target);
    };

    const handleMouseLeave = () => {
      clearHoverHighlight();
    };

    const handleClick = (event: MouseEvent) => {
      const rawTarget = event.target;
      const target = rawTarget instanceof inspectorView.HTMLElement
        ? rawTarget
        : rawTarget instanceof inspectorView.Node && rawTarget.parentElement instanceof inspectorView.HTMLElement
          ? rawTarget.parentElement
          : null;
      if (!target) return;
      const tagName = target.tagName.toLowerCase();
      if (tagName === "html" || tagName === "body") return;
      event.preventDefault();
      event.stopPropagation();
      selectInspectableElement(target);
    };

    inspectorDoc.body.style.cursor = "crosshair";
    inspectorDoc.addEventListener("mousemove", handleMouseMove);
    inspectorDoc.addEventListener("click", handleClick, true);
    inspectorDoc.documentElement.addEventListener("mouseleave", handleMouseLeave);
    inspectorView.addEventListener("scroll", syncSelectedElementPosition, { passive: true });
    inspectorView.addEventListener("resize", syncSelectedElementPosition);
    previewScrollerRef.current?.addEventListener("scroll", syncSelectedElementPosition, { passive: true });
    window.addEventListener("resize", syncSelectedElementPosition);

    inspectorCleanupRef.current = () => {
      clearHoverHighlight();
      clearSelectedHighlight();
      inspectorDoc.removeEventListener("click", handleRouteClick, true);
      inspectorDoc.removeEventListener("mousemove", handleMouseMove);
      inspectorDoc.removeEventListener("click", handleClick, true);
      inspectorDoc.documentElement.removeEventListener("mouseleave", handleMouseLeave);
      inspectorView.removeEventListener("scroll", syncSelectedElementPosition);
      inspectorView.removeEventListener("resize", syncSelectedElementPosition);
      previewScrollerRef.current?.removeEventListener("scroll", syncSelectedElementPosition);
      window.removeEventListener("resize", syncSelectedElementPosition);
      inspectorDoc.documentElement.removeAttribute("data-sitejourney-editing");
      style.remove();
    };
  }, [editMode, selectedElement]);

  function resolveAnchorTarget(doc: Document, anchorId: string) {
    const exact = doc.getElementById(anchorId);
    if (exact) return exact;
    return doc.querySelector<HTMLElement>(`[data-sitejourney-anchor-alias~="${anchorId}"]`);
  }

  useEffect(() => {
    attachPreviewHandlers();
    return () => {
      inspectorCleanupRef.current?.();
      inspectorCleanupRef.current = null;
    };
  }, [attachPreviewHandlers, refreshKey, html]);

  function openTool(name: Exclude<ModalName, null>) {
    if (["code", "share", "transfer"].includes(name) && !canUsePaidTools) {
      setModal("upgrade");
      return;
    }
    if (name === "code") {
      const editableFiles = currentSite.files.filter((item) => !hiddenSourceFiles.has(item.path));
      const file = editableFiles.find((item) => item.path === activeFile) ?? editableFiles[0] ?? currentSite.files[0];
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

  async function saveSelectedElement() {
    if (!selectedElement) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const target = doc.querySelector(selectedElement.selector);
    if (!target) return;
    target.textContent = selectedTextDraft;
    const nextHtml = `<!doctype html>\n${doc.documentElement.outerHTML}`;

    const response = await fetch(`/api/sites/${currentSite.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "file", path: "index.html", content: nextHtml }),
    });
    if (!response.ok) return;
    const data = await response.json();
    setCurrentSite((prev) => ({ ...prev, files: data.files }));
    setSelectedElement((prev) => (prev ? { ...prev, text: selectedTextDraft } : prev));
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
    const formData = new FormData();
    formData.append("siteId", currentSite.id);
    formData.append("file", file);
    const response = await fetch("/api/media", {
      method: "POST",
      body: formData,
    });
    const data = await response.json();
    setCurrentSite((prev) => ({ ...prev, mediaAssets: [data.asset, ...prev.mediaAssets] }));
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

  const inspectorCardHeight = 188;
  const inspectorCardWidth = 324;
  const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
  const inspectorCardLeft = selectedElement ? Math.max(16, Math.min(selectedElement.rect.left, viewportWidth - inspectorCardWidth - 16)) : 0;
  const inspectorCardTop = selectedElement
    ? selectedElement.rect.top > inspectorCardHeight + 96
      ? Math.max(72, selectedElement.rect.top - inspectorCardHeight - 12)
      : selectedElement.rect.top + selectedElement.rect.height + 12
    : 0;

  return (
    <main className="relative h-screen overflow-hidden bg-slate-950 text-slate-100">
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-950 px-4">
        {editMode ? <div className="absolute inset-0 z-20 bg-slate-950/35 backdrop-blur-[1px]" aria-hidden="true" /> : null}
        <div className="relative z-10 flex items-center gap-3">
          <Link href="/dashboard" className="font-semibold">SiteJourney</Link>
          <button type="button" title="Sidebar" aria-label="Sidebar" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-slate-900">
            <PanelLeft className="h-4 w-4" />
          </button>
          {!previewOnly && !editMode ? (
            <Button
              variant="secondary"
              onClick={() => {
              const nextEditMode = true;
              setEditMode(nextEditMode);
              setSelecting(nextEditMode);
              setSelectedElement(null);
            }}
            >
              <Wand2 className="h-4 w-4" />
              Edit Mode
            </Button>
          ) : null}
        </div>
        {!previewOnly ? (
          <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5">
            <Button onClick={() => setModal("tools")}><Settings className="h-4 w-4" />Tools<ChevronDown className="h-3.5 w-3.5" /></Button>
            <PreviewToolbar
              devicePreview={devicePreview}
              previewRoute={previewRoute}
              routeOptions={routeOptions}
              openMenu={openToolbarMenu}
              setOpenMenu={setOpenToolbarMenu}
              setDevicePreview={setDevicePreview}
              setPreviewRoute={setPreviewRoute}
              refreshPreview={() => setRefreshKey((value) => value + 1)}
              openPreview={() => setPreviewOnly(true)}
            />
          </div>
        ) : null}
        {!previewOnly && editMode ? (
          <Button
            className="absolute left-28 top-1/2 z-30 -translate-y-1/2"
            variant="primary"
            onClick={() => {
              const nextEditMode = false;
              setEditMode(nextEditMode);
              setSelecting(nextEditMode);
              setSelectedElement(null);
            }}
          >
            <Wand2 className="h-4 w-4" />
            Exit Edit Mode
          </Button>
        ) : null}
        <div className="relative z-10 flex items-center gap-2">
          {!previewOnly ? (
            <>
              <Button title="Site History" onClick={() => setModal("history")}><History className="h-4 w-4" /></Button>
              <Button variant="primary" onClick={() => setModal("launch")}><Rocket className="h-4 w-4" />Launch Website</Button>
              <Button title="Account" aria-label="Account"><UserCircle className="h-4 w-4" /></Button>
            </>
          ) : (
            <>
              <Button title="Refresh preview" onClick={() => setRefreshKey((value) => value + 1)}><RefreshCcw className="h-4 w-4" /></Button>
              <Button onClick={() => setPreviewOnly(false)}>Exit Preview</Button>
            </>
          )}
        </div>
      </header>

      {previewOnly ? (
        <FullscreenPreview
          html={previewHtml}
          refreshKey={refreshKey}
          devicePreview={devicePreview}
          previewRoute={previewRoute}
          setDevicePreview={setDevicePreview}
          refreshPreview={() => setRefreshKey((value) => value + 1)}
          closePreview={() => setPreviewOnly(false)}
        />
      ) : null}

      {selecting ? (
        <div className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-full bg-green-600 px-4 py-2 text-sm shadow-lg">
          Click on any element to select it · Press ESC to cancel
        </div>
      ) : null}

      <section className={previewOnly || editMode ? "absolute inset-x-0 bottom-0 top-14 min-h-0" : "absolute inset-x-0 bottom-0 top-14 grid min-h-0 grid-cols-[440px_1fr]"}>
        {!previewOnly && !editMode ? (
          <ChatPanel
            messages={currentSite.editorMessages}
            creditsRemaining={creditsRemaining}
            creditsUsed={currentSite.creditsUsed}
            creditsTotal={currentSite.creditsTotal}
            prompt={prompt}
            setPrompt={setPrompt}
            sendMessage={sendMessage}
          />
        ) : null}

        <section className="relative h-full min-h-0 overflow-hidden bg-white">
          <div ref={previewScrollerRef} className="absolute inset-0 overflow-auto bg-white">
            <div
              className={cn(
                "h-full",
                devicePreview === "desktop"
                  ? "w-full"
                  : devicePreview === "tablet"
                    ? "mx-auto w-[768px]"
                    : "mx-auto w-[390px]",
              )}
            >
              <iframe ref={iframeRef} key={`${refreshKey}-${previewRoute}`} title="Sandpack Preview" className="h-full w-full border-0 bg-white" srcDoc={previewHtml} onLoad={attachPreviewHandlers} />
            </div>
          </div>
      {editMode && selectedElement ? (
        <div
          data-testid="selected-element-panel"
          className="pointer-events-auto fixed z-30 w-[324px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_18px_40px_rgba(15,23,42,0.16)] backdrop-blur"
          style={{
            left: `${inspectorCardLeft}px`,
            top: `${inspectorCardTop}px`,
          }}
        >
          <div className="flex items-center gap-2 px-3 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-indigo-500" />
              <span className="truncate text-sm font-medium text-slate-700">Editing this area..</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1e3a8a] px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                <span className="text-[10px] leading-none">{`</>`}</span>
                <span>{`<${selectedElement.tagName}>`}</span>
              </span>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                onClick={clearInspectorState}
                aria-label="Delete selection"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                onClick={clearInspectorState}
                aria-label="Close element editor"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="px-3 pb-3 pt-2">
            <div className="flex items-center gap-2">
              <input
                id="selected-text"
                className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-400"
                value={selectedTextDraft}
                placeholder="Describe your edit..."
                onChange={(event) => setSelectedTextDraft(event.target.value)}
              />
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                onClick={saveSelectedElement}
                aria-label="Send edit"
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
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
      <CodeModal open={modal === "code"} close={() => setModal(null)} files={currentSite.files.filter((file) => !hiddenSourceFiles.has(file.path))} activeFile={activeFile} setActiveFile={(path) => { setActiveFile(path); setFileDraft(currentSite.files.find((file) => file.path === path)?.content ?? ""); }} fileDraft={fileDraft} setFileDraft={setFileDraft} saveFile={saveFile} />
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

function getElementSelector(element: HTMLElement) {
  const parts: string[] = [];
  let current: HTMLElement | null = element;
  while (current && current.tagName.toLowerCase() !== "html") {
    const tag = current.tagName.toLowerCase();
    if (current.id) {
      parts.unshift(`${tag}#${CSS.escape(current.id)}`);
      break;
    }
    const parent: HTMLElement | null = current.parentElement;
    if (!parent) {
      parts.unshift(tag);
      break;
    }
    const currentTagName = current.tagName;
    const sameTagSiblings = Array.from(parent.children).filter((child) => child.tagName === currentTagName);
    if (sameTagSiblings.length > 1) {
      parts.unshift(`${tag}:nth-of-type(${sameTagSiblings.indexOf(current) + 1})`);
    } else {
      parts.unshift(tag);
    }
    current = parent;
  }
  return parts.join(" > ");
}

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

function getPreviewRoutes(html: string): PreviewRouteOption[] {
  if (!html.trim()) return [];

  try {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return extractRouteOptionsFromDocument(doc);
    }
  } catch {
    // Fall back to a string scan during non-browser execution.
  }

  return extractRouteOptionsFromMarkup(html);
}

function extractRouteOptionsFromDocument(doc: Document): PreviewRouteOption[] {
  const navNodes = Array.from(doc.querySelectorAll("nav a, nav button, nav span"));
  const routes = navNodes
    .map((node) => {
      const href = node instanceof HTMLAnchorElement ? node.getAttribute("href") : null;
      const label = normalizeRouteLabel(node.textContent ?? "");
      return buildRouteOption(label, href);
    })
    .filter((route): route is PreviewRouteOption => route !== null);

  return dedupeRoutes(routes);
}

function extractRouteOptionsFromMarkup(html: string): PreviewRouteOption[] {
  const navMatch = html.match(/<nav[\s\S]*?>([\s\S]*?)<\/nav>/i);
  if (!navMatch) return [];

  const entries = Array.from(navMatch[1].matchAll(/<(a|button|span)([^>]*)>([\s\S]*?)<\/\1>/gi))
    .map((match) => {
      const attrs = match[2] ?? "";
      const text = stripHtml(match[3] ?? "");
      const hrefMatch = attrs.match(/href=["']([^"']+)["']/i);
      return buildRouteOption(normalizeRouteLabel(text), hrefMatch?.[1] ?? null);
    })
    .filter((route): route is PreviewRouteOption => route !== null);

  return dedupeRoutes(entries);
}

function buildRouteOption(label: string, href: string | null): PreviewRouteOption | null {
  if (!label) return null;

  if (href) {
    if (href.startsWith("/")) return { label, value: href };
    if (href.startsWith("#") && href.length > 1) return { label, value: `/${slugifyRoute(href.slice(1))}` };
  }

  return { label, value: `/${slugifyRoute(label)}` };
}

function normalizeRouteLabel(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function stripHtml(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function slugifyRoute(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "home";
}

function dedupeRoutes(routes: PreviewRouteOption[]) {
  const seen = new Set<string>();
  return routes.filter((route) => {
    if (seen.has(route.value)) return false;
    seen.add(route.value);
    return true;
  });
}

function ChatPanel({
  messages,
  creditsRemaining,
  creditsUsed,
  creditsTotal,
  prompt,
  setPrompt,
  sendMessage,
  className = "",
}: {
  messages: SitePayload["editorMessages"];
  creditsRemaining: number;
  creditsUsed: number;
  creditsTotal: number;
  prompt: string;
  setPrompt: (value: string) => void;
  sendMessage: () => void;
  className?: string;
}) {
  return (
    <aside className={`flex min-h-0 flex-col border-r border-slate-800 bg-slate-900 ${className}`}>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4">
        {messages.map((message) => (
          <div key={message.id} className={`rounded-lg p-3 text-sm ${message.role === "user" ? "ml-12 bg-blue-600 text-white" : "mr-8 bg-slate-800 text-slate-200"}`}>
            {message.content}
          </div>
        ))}
      </div>
      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
          <span>{creditsRemaining} credits remaining</span>
          <span>{creditsUsed} / {creditsTotal} credits</span>
        </div>
        <textarea className="min-h-24 w-full resize-none rounded-md border border-slate-700 bg-slate-950 p-3 text-sm" placeholder="Describe what you want to build..." value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        <div className="mt-3 flex items-center justify-end">
          <Button variant="primary" onClick={sendMessage}><Send className="h-4 w-4" />Send</Button>
        </div>
      </div>
    </aside>
  );
}

function PreviewToolbar({
  devicePreview,
  previewRoute,
  routeOptions,
  openMenu,
  setOpenMenu,
  setDevicePreview,
  setPreviewRoute,
  refreshPreview,
  openPreview,
}: {
  devicePreview: DevicePreview;
  previewRoute: PreviewRoute;
  routeOptions: PreviewRouteOption[];
  openMenu: ToolbarMenu;
  setOpenMenu: (menu: ToolbarMenu) => void;
  setDevicePreview: (device: DevicePreview) => void;
  setPreviewRoute: (route: PreviewRoute) => void;
  refreshPreview: () => void;
  openPreview: () => void;
}) {
  const activeDevice = deviceOptions.find((device) => device.value === devicePreview) ?? deviceOptions[0];
  const ActiveDeviceIcon = activeDevice.Icon;

  return (
    <div className="relative flex h-9 items-center rounded-md border border-slate-200 bg-white text-slate-600 shadow-sm">
      <button
        type="button"
        title="Device preview"
        aria-label="Device preview"
        className="inline-flex h-full items-center gap-1 rounded-l-md px-2.5 hover:bg-slate-50"
        onClick={() => setOpenMenu(openMenu === "device" ? null : "device")}
      >
        <ActiveDeviceIcon className="h-4 w-4" />
      </button>
      <div className="h-5 w-px bg-slate-200" />
      <button
        type="button"
        aria-label={`Route ${previewRoute}`}
        className="inline-flex h-full min-w-24 items-center gap-1 px-2.5 text-sm hover:bg-slate-50"
        onClick={() => setOpenMenu(openMenu === "route" ? null : "route")}
      >
        <span>{previewRoute}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      <div className="h-5 w-px bg-slate-200" />
      <button type="button" title="Refresh preview" aria-label="Refresh preview" className="inline-flex h-full items-center px-2.5 hover:bg-slate-50" onClick={refreshPreview}>
        <RefreshCcw className="h-4 w-4" />
      </button>
      <button type="button" title="Open full preview" aria-label="Open full preview" className="inline-flex h-full items-center rounded-r-md px-2.5 hover:bg-slate-50" onClick={openPreview}>
        <Eye className="h-4 w-4" />
      </button>

      {openMenu === "device" ? (
        <div className="absolute left-0 top-10 z-40 w-36 rounded-md border border-slate-200 bg-white p-1 text-slate-700 shadow-lg">
          {deviceOptions.map(({ label, ariaLabel, value, Icon }) => (
            <button
              key={value}
              type="button"
              aria-label={ariaLabel}
              className={cn(
                "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100",
                devicePreview === value && "bg-slate-100 text-slate-950",
              )}
              onClick={() => {
                setDevicePreview(value);
                setOpenMenu(null);
              }}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {openMenu === "route" ? (
        <div className="absolute left-9 top-10 z-40 w-44 rounded-md border border-slate-200 bg-white p-1 text-slate-700 shadow-lg">
          {routeOptions.map((route) => (
            <button
              key={route.value}
              type="button"
              className={cn(
                "block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100",
                previewRoute === route.value && "bg-slate-100 text-slate-950",
              )}
              onClick={() => {
                setPreviewRoute(route.value);
                setOpenMenu(null);
              }}
            >
              {route.value}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FullscreenPreview({
  html,
  refreshKey,
  devicePreview,
  previewRoute,
  setDevicePreview,
  refreshPreview,
  closePreview,
}: {
  html: string;
  refreshKey: number;
  devicePreview: DevicePreview;
  previewRoute: PreviewRoute;
  setDevicePreview: (device: DevicePreview) => void;
  refreshPreview: () => void;
  closePreview: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#111214] text-slate-200">
      <div className="relative flex h-10 items-center justify-center border-b border-black/20 bg-[#1b1c1f]">
        <div className="flex items-center gap-5">
          {deviceOptions.map(({ ariaLabel, value, Icon }) => (
            <button
              key={value}
              type="button"
              title={ariaLabel}
              aria-label={ariaLabel}
              aria-pressed={devicePreview === value}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white",
                devicePreview === value && "bg-white/15 text-white",
              )}
              onClick={() => setDevicePreview(value)}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <button type="button" title="Refresh preview" aria-label="Refresh preview" className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white" onClick={refreshPreview}>
            <RefreshCcw className="h-4 w-4" />
          </button>
        </div>
        <button type="button" title="Close preview" aria-label="Close preview" className="absolute right-4 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white" onClick={closePreview}>
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="h-[calc(100vh-40px)] overflow-auto bg-black p-4">
        <div
          className={cn(
            "mx-auto h-full bg-white",
            devicePreview === "desktop"
              ? "w-full"
              : devicePreview === "tablet"
                ? "w-[768px]"
                : "w-[390px]",
          )}
        >
          <iframe key={`fullscreen-${refreshKey}-${previewRoute}`} title="Full Preview" className="h-full w-full border-0 bg-white" srcDoc={html} />
        </div>
      </div>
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
      {assets.length === 0 ? <p className="mt-8 rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">No media yet</p> : <div className="mt-5 grid gap-3 md:grid-cols-3">{assets.map((asset) => <img key={asset.id} src={asset.url ?? asset.dataUrl ?? ""} alt={asset.name} className="aspect-video rounded-md object-cover" />)}</div>}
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
