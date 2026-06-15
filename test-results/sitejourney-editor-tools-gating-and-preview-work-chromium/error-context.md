# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sitejourney.spec.ts >> editor tools, gating, and preview work
- Location: tests\sitejourney.spec.ts:161:5

# Error details

```
Error: expect(received).toBeTruthy()

Received: false
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - complementary [ref=e3]:
      - link "SiteJourney" [ref=e4] [cursor=pointer]:
        - /url: /
      - navigation [ref=e5]:
        - link "Dashboard" [ref=e6] [cursor=pointer]:
          - /url: /dashboard
          - img [ref=e7]
          - text: Dashboard
        - link "Websites" [ref=e10] [cursor=pointer]:
          - /url: /dashboard/websites
          - img [ref=e11]
          - text: Websites
        - link "Inbox" [ref=e16] [cursor=pointer]:
          - /url: /dashboard/inbox
          - img [ref=e17]
          - text: Inbox
        - link "Domains" [ref=e20] [cursor=pointer]:
          - /url: /dashboard/domains
          - img [ref=e21]
          - text: Domains
        - link "Studio" [ref=e26] [cursor=pointer]:
          - /url: /dashboard/studio
          - img [ref=e27]
          - text: Studio
        - link "Plans" [ref=e30] [cursor=pointer]:
          - /url: /dashboard/plans
          - img [ref=e31]
          - text: Plans
        - link "Settings" [ref=e35] [cursor=pointer]:
          - /url: /dashboard/settings
          - img [ref=e36]
          - text: Settings
    - main [ref=e39]:
      - generic [ref=e40]:
        - generic [ref=e41]:
          - paragraph [ref=e42]: Welcome back
          - heading "yinhuadong007" [level=1] [ref=e43]
        - link "Websites" [ref=e44] [cursor=pointer]:
          - /url: /dashboard/websites
      - generic [ref=e46]:
        - generic [ref=e47]:
          - generic [ref=e48]:
            - paragraph [ref=e49]: Websites
            - paragraph [ref=e50]: 93 websites
          - generic [ref=e51]:
            - paragraph [ref=e52]: Unread inbox
            - paragraph [ref=e53]: 1 unread
          - generic [ref=e54]:
            - paragraph [ref=e55]: Current plan
            - paragraph [ref=e56]: Pro
        - generic [ref=e57]:
          - link "Create or manage websites Open your generated websites or start a new SiteJourney AI build." [ref=e58] [cursor=pointer]:
            - /url: /dashboard/websites
            - heading "Create or manage websites" [level=2] [ref=e59]
            - paragraph [ref=e60]: Open your generated websites or start a new SiteJourney AI build.
          - generic [ref=e61]:
            - img [ref=e62]
            - heading "No published websites" [level=2] [ref=e67]
            - paragraph [ref=e68]: The captured dashboard shows no websites in the visible list.
  - alert [ref=e69]
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | 
  3   | async function login(page: import("@playwright/test").Page) {
  4   |   await page.goto("/login");
  5   |   await page.getByRole("button", { name: /log in/i }).click();
  6   |   await expect(page).toHaveURL(/dashboard/);
  7   | }
  8   | 
  9   | async function createSite(page: import("@playwright/test").Page, title = "Northstar Studio") {
  10  |   const response = await page.request.post("/api/sites", {
  11  |     data: {
  12  |       title,
  13  |       description: "A calm service website for launch planning.",
  14  |       websiteType: "simple-page",
  15  |       colorChoice: "ai-decide",
  16  |       styleChoice: "clean-modern",
  17  |       logoChoice: "ai-generated",
  18  |     },
  19  |   });
> 20  |   expect(response.ok()).toBeTruthy();
      |                         ^ Error: expect(received).toBeTruthy()
  21  |   const data = await response.json();
  22  |   return data.site as { id: string; title: string; description: string };
  23  | }
  24  | 
  25  | test("public pages and login flow work", async ({ page }) => {
  26  |   await page.goto("/");
  27  |   await expect(page.getByText("Your Website")).toBeVisible();
  28  |   await page.goto("/pricing");
  29  |   await expect(page.getByText("Choose your plan")).toBeVisible();
  30  |   await page.goto("/support");
  31  |   await expect(page.getByText("support@sitejourney.ai")).toBeVisible();
  32  |   await login(page);
  33  | });
  34  | 
  35  | test("dashboard pages are reachable", async ({ page }) => {
  36  |   await login(page);
  37  |   for (const route of ["/dashboard/websites", "/dashboard/inbox", "/dashboard/domains", "/dashboard/studio", "/dashboard/plans", "/dashboard/settings"]) {
  38  |     await page.goto(route);
  39  |     await expect(page.locator("body")).toContainText(/Websites|Inbox|Go live|AI Business Studio|Choose your plan|Settings/);
  40  |   }
  41  | });
  42  | 
  43  | test("website creation flow creates a site, opens it, and lists it", async ({ page }) => {
  44  |   await login(page);
  45  |   const siteTitle = `Cedar Launch ${Date.now()}`;
  46  |   await page.goto("/dashboard/websites");
  47  | 
  48  |   await expect(page.getByRole("heading", { name: "Websites", exact: true })).toBeVisible();
  49  |   await page.getByRole("button", { name: "Create website" }).click();
  50  | 
  51  |   await page.getByLabel("Business name").fill(siteTitle);
  52  |   await page.getByLabel("Describe your business").fill("A focused consulting website for launch operations.");
  53  |   await page.getByRole("button", { name: "Start building" }).click({ force: true });
  54  | 
  55  |   await page.getByRole("button", { name: /Simple Page/ }).first().click();
  56  |   await page.getByRole("button", { name: /Clean & Modern/ }).first().click();
  57  |   await page.getByRole("button", { name: /Let SiteJourney AI decide/ }).first().click();
  58  |   await page.getByRole("button", { name: "Upload my own" }).click();
  59  |   await page.getByLabel("Browse files").setInputFiles({
  60  |     name: "cedar-logo.png",
  61  |     mimeType: "image/png",
  62  |     buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l4Z84wAAAABJRU5ErkJggg==", "base64"),
  63  |   });
  64  |   await expect(page.getByText("cedar-logo.png")).toBeVisible();
  65  |   const logoSrc = await page.locator('p', { hasText: "cedar-logo.png" }).locator("xpath=preceding-sibling::div[1]//img").getAttribute("src");
  66  |   expect(logoSrc).toMatch(/^\/api\/resources\//);
  67  |   const logoResponse = await page.request.get(new URL(logoSrc ?? "", page.url()).toString());
  68  |   expect(logoResponse.ok()).toBeTruthy();
  69  |   await page.getByRole("button", { name: "Continue" }).click();
  70  |   await page.getByRole("button", { name: "Continue" }).click();
  71  |   await page.getByRole("button", { name: "Finish building" }).click({ force: true });
  72  | 
  73  |   await expect(page).toHaveURL(/\/site\/[^/]+$/, { timeout: 30000 });
  74  |   const createdSiteId = page.url().split("/").pop();
  75  |   const createdSiteResponse = await page.request.get(`/api/sites/${createdSiteId}`);
  76  |   expect(createdSiteResponse.ok()).toBeTruthy();
  77  |   const createdSitePayload = await createdSiteResponse.json();
  78  |   expect(createdSitePayload.site.mediaAssets).toHaveLength(1);
  79  |   expect(createdSitePayload.site.mediaAssets[0].url).toMatch(/^\/api\/resources\//);
  80  |   await expect(page.frameLocator("iframe").getByRole("heading", { name: siteTitle })).toBeVisible();
  81  | 
  82  |   await page.goto("/dashboard/websites");
  83  |   await expect(page.getByText(siteTitle)).toBeVisible();
  84  | });
  85  | 
  86  | test("public home builder can upload a logo and create a site without manual login", async ({ page }) => {
  87  |   const siteTitle = `Public Cedar ${Date.now()}`;
  88  | 
  89  |   await page.goto("/");
  90  |   await page.getByLabel("Business name").fill(siteTitle);
  91  |   await page.getByLabel("Describe your business").fill("A calm public-facing consulting website with a custom logo.");
  92  |   await page.getByRole("button", { name: "Start building" }).click({ force: true });
  93  | 
  94  |   await page.getByRole("button", { name: /Simple Page/ }).first().click();
  95  |   await page.getByRole("button", { name: /Clean & Modern/ }).first().click();
  96  |   await page.getByRole("button", { name: /Let SiteJourney AI decide/ }).first().click();
  97  |   await page.getByRole("button", { name: "Upload my own" }).click();
  98  |   await page.getByLabel("Browse files").setInputFiles({
  99  |     name: "public-logo.png",
  100 |     mimeType: "image/png",
  101 |     buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l4Z84wAAAABJRU5ErkJggg==", "base64"),
  102 |   });
  103 |   await expect(page.getByText("public-logo.png")).toBeVisible();
  104 |   await expect(page.getByText("Unauthorized")).toHaveCount(0);
  105 | 
  106 |   const logoSrc = await page.locator('p', { hasText: "public-logo.png" }).locator("xpath=preceding-sibling::div[1]//img").getAttribute("src");
  107 |   expect(logoSrc).toMatch(/^\/api\/resources\//);
  108 |   const logoResponse = await page.request.get(new URL(logoSrc ?? "", page.url()).toString());
  109 |   expect(logoResponse.ok()).toBeTruthy();
  110 |   const sessionCookie = (await page.context().cookies()).find((cookie) => cookie.name === "sj_session");
  111 |   expect(sessionCookie?.value).toBeTruthy();
  112 | 
  113 |   await page.goto("/dashboard");
  114 |   await expect(page).toHaveURL(/\/dashboard$/);
  115 |   await expect(page.locator("body")).toContainText(/Dashboard|Websites|AI Business Studio/);
  116 | });
  117 | 
  118 | test("site creation stores a json-render Next spec and preview files", async ({ page }) => {
  119 |   await login(page);
  120 |   const site = await createSite(page, "Spec Backed Site");
```