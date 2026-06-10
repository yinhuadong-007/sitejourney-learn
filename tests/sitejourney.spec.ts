import { test, expect } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: /log in/i }).click();
  await expect(page).toHaveURL(/dashboard/);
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
  for (const route of ["/dashboard/inbox", "/dashboard/domains", "/dashboard/studio", "/dashboard/plans", "/dashboard/settings"]) {
    await page.goto(route);
    await expect(page.locator("body")).toContainText(/Inbox|Go live|AI Business Studio|Choose your plan|Settings/);
  }
});

test("template library API lists summaries and filters by source", async ({ request }) => {
  const response = await request.get("/api/templates");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();

  expect(body.templates).toHaveLength(6);
  expect(body.templates.map((template: { slug: string }) => template.slug)).toEqual([
    "launch-ui-starter",
    "simple-finance",
    "celestial-saas",
    "ai-saas",
    "saasy-dark",
    "pixa-ai",
  ]);
  expect(body.templates.every((template: { files?: unknown }) => template.files === undefined)).toBeTruthy();

  const filteredResponse = await request.get("/api/templates?source=awesome-landing-pages");
  expect(filteredResponse.ok()).toBeTruthy();
  const filteredBody = await filteredResponse.json();
  expect(filteredBody.templates).toHaveLength(5);
  expect(filteredBody.templates.every((template: { source: string }) => template.source === "awesome-landing-pages")).toBeTruthy();
});

test("template library API returns template files and not-found responses", async ({ request }) => {
  const response = await request.get("/api/templates/ai-saas");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();

  expect(body.template.slug).toBe("ai-saas");
  expect(body.template.files.map((file: { path: string }) => file.path)).toEqual(["index.html", "styles.css", "script.js"]);
  expect(body.template.files.every((file: { content: string }) => file.content.length > 0)).toBeTruthy();

  const missingResponse = await request.get("/api/templates/not-found");
  expect(missingResponse.status()).toBe(404);
  await expect(missingResponse.json()).resolves.toEqual({ error: "Template not found" });
});

test("editor tools, gating, and preview work", async ({ page }) => {
  await login(page);
  await page.request.post("/api/plans", { data: { plan: "free" } });
  await page.goto("/site/4bb4ce57-46fa-4de5-98d1-8b826e87c36a");
  await expect(page.getByText("60 credits remaining")).toBeVisible();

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

  await expect(page.getByRole("button", { name: "Desktop preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tablet preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mobile preview" })).toBeVisible();

  await page.getByRole("button", { name: /Visual Editor/i }).click();
  await expect(page.getByText(/Click on any element/)).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByPlaceholder("Describe what you want to build...").fill("翻译首页");
  await page.getByRole("button", { name: /Send/i }).click();
  await expect(page.getByText(/Chinese-language direction|focused simulated edit/)).toBeVisible();
});

test("code editor save survives reload", async ({ page }) => {
  await login(page);
  await page.request.post("/api/plans", { data: { plan: "pro" } });
  await page.goto("/site/4bb4ce57-46fa-4de5-98d1-8b826e87c36a");

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.getByText("index.html")).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible();

  await page.getByText("Save file").click();
  await page.reload();

  await page.getByRole("button", { name: "Tools", exact: true }).click();
  await page.getByRole("button", { name: "Code" }).click();
  await expect(page.locator(".monaco-editor")).toContainText("Engineering the impossible.");
});
