import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: /log in/i }).click();
  await expect(page).toHaveURL(/dashboard/);
}

async function createSite(page: import("@playwright/test").Page, title = "Northstar Studio") {
  const response = await page.request.post("/api/sites", {
    data: {
      title,
      description: "A calm service website for launch planning.",
      websiteType: "simple-page",
      colorChoice: "ai-decide",
      styleChoice: "clean-modern",
      logoChoice: "ai-generated",
    },
  });
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  return data.site as { id: string; title: string; description: string };
}

test("public pages and login flow work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Your Website")).toBeVisible();
  await page.goto("/pricing");
  await expect(page.getByText("Choose your plan")).toBeVisible();
  await page.goto("/support");
  await expect(page.getByText("support@sitejourney.ai")).toBeVisible();
  await login(page);
});

test("dashboard pages are reachable", async ({ page }) => {
  await login(page);
  for (const route of ["/dashboard/websites", "/dashboard/inbox", "/dashboard/domains", "/dashboard/studio", "/dashboard/plans", "/dashboard/settings"]) {
    await page.goto(route);
    await expect(page.locator("body")).toContainText(/Websites|Inbox|Go live|AI Business Studio|Choose your plan|Settings/);
  }
});

test("website creation flow creates a site, opens it, and lists it", async ({ page }) => {
  await login(page);
  const siteTitle = `Cedar Launch ${Date.now()}`;
  await page.goto("/dashboard/websites");

  await expect(page.getByRole("heading", { name: "Websites", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create website" }).click();

  await page.getByLabel("Business name").fill(siteTitle);
  await page.getByLabel("Describe your business").fill("A focused consulting website for launch operations.");
  await page.getByRole("button", { name: "Start building" }).click({ force: true });

  await page.getByRole("button", { name: /Simple Page/ }).first().click();
  await page.getByRole("button", { name: /Clean & Modern/ }).first().click();
  await page.getByRole("button", { name: /Let SiteJourney AI decide/ }).first().click();
  await page.getByRole("button", { name: "Upload my own" }).click();
  await page.getByLabel("Browse files").setInputFiles({
    name: "cedar-logo.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l4Z84wAAAABJRU5ErkJggg==", "base64"),
  });
  await expect(page.getByText("cedar-logo.png")).toBeVisible();
  const logoSrc = await page.locator('p', { hasText: "cedar-logo.png" }).locator("xpath=preceding-sibling::div[1]//img").getAttribute("src");
  expect(logoSrc).toMatch(/^\/api\/resources\//);
  const logoResponse = await page.request.get(new URL(logoSrc ?? "", page.url()).toString());
  expect(logoResponse.ok()).toBeTruthy();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Finish building" }).click({ force: true });

  await expect(page).toHaveURL(/\/site\/[^/]+$/, { timeout: 30000 });
  const createdSiteId = page.url().split("/").pop();
  const createdSiteResponse = await page.request.get(`/api/sites/${createdSiteId}`);
  expect(createdSiteResponse.ok()).toBeTruthy();
  const createdSitePayload = await createdSiteResponse.json();
  expect(createdSitePayload.site.mediaAssets).toHaveLength(1);
  expect(createdSitePayload.site.mediaAssets[0].url).toMatch(/^\/api\/resources\//);
  await expect(page.frameLocator("iframe").getByRole("heading", { name: siteTitle })).toBeVisible();
  const unsplashImageCount = await page.frameLocator("iframe").locator("img[src*='images.unsplash.com']").count();
  expect(unsplashImageCount).toBeGreaterThan(0);

  await page.goto("/dashboard/websites");
  await expect(page.getByText(siteTitle)).toBeVisible();
});

test("public home builder can upload a logo and create a site without manual login", async ({ page }) => {
  const siteTitle = `Public Cedar ${Date.now()}`;

  await page.goto("/");
  await page.getByLabel("Business name").fill(siteTitle);
  await page.getByLabel("Describe your business").fill("A calm public-facing consulting website with a custom logo.");
  await page.getByRole("button", { name: "Start building" }).click({ force: true });

  await page.getByRole("button", { name: /Simple Page/ }).first().click();
  await page.getByRole("button", { name: /Clean & Modern/ }).first().click();
  await page.getByRole("button", { name: /Let SiteJourney AI decide/ }).first().click();
  await page.getByRole("button", { name: "Upload my own" }).click();
  await page.getByLabel("Browse files").setInputFiles({
    name: "public-logo.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l4Z84wAAAABJRU5ErkJggg==", "base64"),
  });
  await expect(page.getByText("public-logo.png")).toBeVisible();
  await expect(page.getByText("Unauthorized")).toHaveCount(0);

  const logoSrc = await page.locator('p', { hasText: "public-logo.png" }).locator("xpath=preceding-sibling::div[1]//img").getAttribute("src");
  expect(logoSrc).toMatch(/^\/api\/resources\//);
  const logoResponse = await page.request.get(new URL(logoSrc ?? "", page.url()).toString());
  expect(logoResponse.ok()).toBeTruthy();
  const sessionCookie = (await page.context().cookies()).find((cookie) => cookie.name === "sj_session");
  expect(sessionCookie?.value).toBeTruthy();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator("body")).toContainText(/Dashboard|Websites|AI Business Studio/);
});

test("site creation stores a json-render Next spec and preview files", async ({ page }) => {
  await login(page);
  const site = await createSite(page, "Spec Backed Site");
  const response = await page.request.get(`/api/sites/${site.id}`);
  expect(response.ok()).toBeTruthy();

  const data = await response.json();
  const files = data.site.files as { path: string; content: string }[];
  const specFile = files.find((file) => file.path === "sitejourney.spec.json");
  const htmlFile = files.find((file) => file.path === "index.html");

  expect(specFile).toBeTruthy();
  expect(htmlFile?.content).toContain('href="#features"');
  expect(htmlFile?.content).toContain('href="#process"');
  expect(htmlFile?.content).toContain('href="#message"');
  expect(htmlFile?.content).toContain("Spec Backed Site");

  const parsed = JSON.parse(specFile?.content ?? "{}");
  expect(parsed.format).toBe("sitejourney-json-render-next");
  expect(parsed.generator).toBe("vercel-labs/json-render");
  expect(parsed.generation.provider).toBe("fallback");
  expect(["missing-ai-api-key", "deterministic-builder"]).toContain(parsed.generation.reason);
  expect(parsed.spec.routes["/"].layout).toBe("main");
  expect(parsed.spec.routes["/"].page.root).toBe("landing-page");
  expect(JSON.stringify(parsed.spec)).toContain("images.unsplash.com");
});

test("site preview inlines local css and script files", async ({ page }) => {
  await login(page);
  const site = await createSite(page, "Inline Asset Site");
  const missingPreviewAssets: string[] = [];

  page.on("response", (response) => {
    const url = response.url();
    if (response.status() === 404 && /\/site\/(?:styles\.css|script\.js)$/.test(url)) {
      missingPreviewAssets.push(url);
    }
  });

  await page.goto(`/site/${site.id}`);
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Inline Asset Site" })).toBeVisible();
  expect(missingPreviewAssets).toEqual([]);
});

test("editor tools, gating, and preview work", async ({ page }) => {
  await login(page);
  const site = await createSite(page, "Editor Test Site");
  await page.request.post("/api/plans", { data: { plan: "free" } });
  await page.goto(`/site/${site.id}`);
  await expect(page.getByText("100 credits remaining")).toBeVisible();
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Editor Test Site" })).toBeVisible();
  await expect(page.frameLocator("iframe").getByRole("link", { name: "Start the conversation" })).toHaveCount(0);

  const previewSection = page.locator("section.relative.bg-white");
  const iframe = page.locator("iframe");
  const [previewBox, iframeBox] = await Promise.all([previewSection.boundingBox(), iframe.boundingBox()]);
  expect(previewBox).not.toBeNull();
  expect(iframeBox).not.toBeNull();
  expect(Math.abs((previewBox?.height ?? 0) - (iframeBox?.height ?? 0))).toBeLessThanOrEqual(2);

  await page.getByRole("button", { name: "Device preview" }).click();
  await page.getByRole("button", { name: "Tablet preview" }).click();
  const tabletBox = await iframe.boundingBox();
  expect(tabletBox).not.toBeNull();
  expect(Math.abs((tabletBox?.width ?? 0) - (iframeBox?.width ?? 0))).toBeGreaterThan(20);
  expect(Math.abs((tabletBox?.x ?? 0) - ((previewBox?.x ?? 0) + ((previewBox?.width ?? 0) - (tabletBox?.width ?? 0)) / 2))).toBeLessThanOrEqual(16);

  await page.getByRole("button", { name: "Device preview" }).click();
  await page.getByRole("button", { name: "Mobile preview" }).click();
  const mobileBox = await iframe.boundingBox();
  expect(mobileBox).not.toBeNull();
  expect(mobileBox?.width ?? 0).toBeLessThan(tabletBox?.width ?? 0);
  expect(Math.abs((mobileBox?.x ?? 0) - ((previewBox?.x ?? 0) + ((previewBox?.width ?? 0) - (mobileBox?.width ?? 0)) / 2))).toBeLessThanOrEqual(16);

  await page.getByRole("button", { name: "Route /features" }).click();
  await expect(page.getByRole("button", { name: "/features", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "/process", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "/message", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "/message", exact: true }).click();
  await expect(page.getByRole("button", { name: "Route /message" })).toBeVisible();

  await page.getByRole("button", { name: "Open full preview" }).click();
  await expect(page.locator('iframe[title="Full Preview"]')).toBeVisible();
  await page.getByRole("button", { name: "Close preview" }).click();
  await expect(page.locator('iframe[title="Full Preview"]')).toHaveCount(0);

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Media" }).click();
  await expect(page.getByText("No media yet")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.getByText("Choose your plan")).toBeVisible();
  await page.getByRole("button", { name: "Get Started" }).first().click();

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.getByText("index.html")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Device preview" }).click();
  await expect(page.getByRole("button", { name: "Desktop preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tablet preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mobile preview" })).toBeVisible();
  await page.keyboard.press("Escape");

  const toolsButton = page.getByRole("button", { name: "Tools", exact: true });
  const headerBoxBeforeScroll = await toolsButton.boundingBox();
  expect(headerBoxBeforeScroll).not.toBeNull();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const headerBoxAfterScroll = await toolsButton.boundingBox();
  expect(headerBoxAfterScroll).not.toBeNull();
  expect(Math.abs((headerBoxAfterScroll?.y ?? 0) - (headerBoxBeforeScroll?.y ?? 0))).toBeLessThanOrEqual(2);

  await page.getByRole("button", { name: "Edit Mode" }).click();
  await expect(page.getByText(/Click on any element/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Chat" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "SiteJourney" }).click({ trial: true, timeout: 2000 })).rejects.toThrow();
  await expect(page.getByRole("button", { name: "Tools", exact: true }).click({ trial: true, timeout: 2000 })).rejects.toThrow();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Exit Edit Mode" }).click();

  await page.getByPlaceholder("Describe what you want to build...").fill("翻译首页");
  await page.getByRole("button", { name: /Send/i }).click();
  await expect(page.getByText(/Chinese-language direction|focused simulated edit/)).toBeVisible();
});

test("edit mode uses full-screen selection and can update a single element", async ({ page }) => {
  await login(page);
  const site = await createSite(page, "Visual Edit Site");
  await page.goto(`/site/${site.id}`);

  await page.getByRole("button", { name: "Edit Mode" }).click();
  await expect(page.getByText("Click on any element to select it")).toBeVisible();
  await expect(page.getByPlaceholder("Describe what you want to build...")).toHaveCount(0);

  const previewSection = page.locator("section.relative.bg-white");
  const previewBox = await previewSection.boundingBox();
  expect(previewBox).not.toBeNull();
  expect(previewBox?.width ?? 0).toBeGreaterThan(1100);

  const iframe = page.frameLocator("iframe");
  const footer = iframe.locator("footer");
  const heroHeading = iframe.getByRole("heading", { name: "Visual Edit Site" });
  const selectedPanel = page.getByTestId("selected-element-panel");

  await footer.hover();
  await expect(footer).toHaveCSS("outline-color", "rgb(52, 211, 153)");

  await heroHeading.hover();
  await expect(heroHeading).toHaveCSS("outline-color", "rgb(244, 114, 182)");

  await heroHeading.click();
  await expect(page.getByText("Editing this area..")).toBeVisible();
  await expect(page.getByText("<h1>", { exact: false })).toBeVisible();
  await expect(heroHeading).toHaveCSS("outline-color", "rgb(34, 197, 94)");
  const heroBox = await heroHeading.boundingBox();
  const selectedPanelBox = await selectedPanel.boundingBox();
  expect(selectedPanelBox).not.toBeNull();
  expect(heroBox).not.toBeNull();
  expect(Math.abs((selectedPanelBox?.x ?? 0) - (heroBox?.x ?? 0))).toBeLessThan(250);
  expect(Math.abs((selectedPanelBox?.y ?? 0) - (heroBox?.y ?? 0))).toBeLessThan(250);
  expect(selectedPanelBox?.width ?? 0).toBeGreaterThan(280);
  expect(selectedPanelBox?.width ?? 0).toBeLessThan(360);

  await footer.hover();
  await expect(heroHeading).toHaveCSS("outline-color", "rgb(34, 197, 94)");
  await expect(footer).toHaveCSS("outline-color", "rgb(52, 211, 153)");

  await page.getByPlaceholder("Describe your edit...").fill("Updated single element");
  await page.getByRole("button", { name: "Send edit" }).click();

  await expect(iframe.getByRole("heading", { name: "Updated single element" })).toBeVisible();
  await page.reload();
  await expect(iframe.getByRole("heading", { name: "Updated single element" })).toBeVisible();
});

test("code editor save survives reload", async ({ page }) => {
  await login(page);
  const site = await createSite(page, "Code Save Site");
  await page.request.post("/api/plans", { data: { plan: "pro" } });
  await page.goto(`/site/${site.id}`);

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.getByText("index.html")).toBeVisible();
  await expect(page.getByText("sitejourney.spec.json")).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 15000 });

  await page.getByText("Save file").click();
  await page.reload();

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.locator(".monaco-editor")).toContainText("Code Save Site");
});
