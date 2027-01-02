import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

async function download(page: Page, name: string) {
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name, exact: true }).click();
  return readFile(await (await event).path(), "utf8");
}
async function connect(baseURL: string) {
  const client = new Client({ name: "web-tests", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", baseURL)));
  return client;
}
test("Calculator replays the selected plan and custom costs over Streamable HTTP", async ({
  page,
  baseURL,
}) => {
  const client = await connect(baseURL!);
  try {
    expect(await client.ping()).toEqual({});
    expect((await client.listTools()).tools).toHaveLength(6);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(".stats")).toContainText("$24.78");
    await page.getByText("Channel settings", { exact: true }).click();
    await page.getByLabel("Shopify plan").selectOption("advanced");
    await page.locator("button.channelRow").filter({ hasText: "Shopify" }).click();
    await page.locator(".breakdown").getByLabel("Ad spend").fill("1.25");
    await page.getByText("MCP request and estimate").click();
    const replay = JSON.parse((await page.locator("pre").textContent())!);
    const response = await client.callTool({ name: replay.tool, arguments: replay.arguments });
    expect(response.structuredContent).toMatchObject(replay.result);
    expect(replay.result).toMatchObject({ totalMarketplaceFees: 1.3, netProfit: 23.69 });
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.getByLabel("Ad spend").fill("");
    await expect(page.locator(".stats")).toContainText("Unknown");
    await page.getByLabel("Ad spend").fill("0");
    await page.getByLabel("Item price").fill("500");
    await page.getByLabel("Product category").selectOption("furniture");
    await expect(page.locator("button.channelRow").filter({ hasText: "Walmart" })).toContainText("$60.00");
    expect(await download(page, "Export comparison CSV")).toContain("Walmart");
  } finally {
    await client.close();
  }
});
test("Catalog stays local, shows exclusions and exports the selected identifier format", async ({ page }) => {
  await page.goto("/amazon-2027", { waitUntil: "networkidle" });
  const template = await download(page, "CSV template");
  const sample = await download(page, "Download sample CSV");
  expect(sample).toContain(template);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  const picker = page.getByLabel("Upload SKU file");
  await picker.setInputFiles({
    name: "wrong.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("x"),
  });
  await expect(page.locator("main").getByRole("alert")).toContainText("CSV or TSV");
  const input = sample + "\r\nBAD-ONE,5,10,12,3,,0,1,2,10";
  await picker.setInputFiles({ name: "catalog.csv", mimeType: "text/csv", buffer: Buffer.from(input) });
  await expect(page.getByText("4 included", { exact: false })).toBeVisible();
  await expect(page.locator("main").getByRole("alert")).toContainText("adSpend");
  await expect(page.locator(".stats")).toContainText("-$121.25");
  await page.getByLabel("Filter SKUs").selectOption({ label: "Newly below" });
  await expect(page.locator("button.skuRow")).toHaveCount(1);
  await page.getByText("DESK-01").click();
  await expect(page.locator(".skuDetail")).toContainText("21.00% → 19.00%");
  expect(await download(page, "Export all results")).toContain("25.39");
  expect(await download(page, "Download all issues")).toContain("BAD-ONE");
  await page.getByLabel("Hide SKUs in exports").check();
  expect(await download(page, "Export all results")).not.toContain("DESK-01");
  expect(await download(page, "Download all issues")).not.toContain("BAD-ONE");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.getByText("Paste spreadsheet rows").click();
  await page.getByLabel("Paste SKU data with headers").fill(sample.replaceAll(",", "\t"));
  await page.getByRole("button", { name: "Analyze pasted rows" }).click();
  await expect(page.locator(".stats")).toContainText("-$1,455.00");
  expect(requests.filter((url) => /^https?:/.test(url))).toEqual([]);
});
test("Mobile navigation, sample and narrow views", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByLabel("Item price")).toBeInViewport();
  await expect(page.locator(".mobileResult")).toContainText("TikTok Shop");
  await page.getByLabel("Open navigation").click();
  await page.getByRole("link", { name: /Amazon 2027/ }).click();
  const demo = page.getByRole("button", { name: "Try sample catalog" });
  await expect(demo).toHaveCSS("color", "rgb(16, 29, 56)");
  await demo.click();
  await expect(page.getByText("DESK-01")).toBeVisible();
  for (const width of [320, 390, 820, 1165]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  for (const path of ["/sources", "/changelog", "/developers", "/guides", "/guides/jewelry-seller-fees-2026", "/compare/amazon-vs-tiktok-shop-25", "/compare/amazon-vs-tiktok-shop-25-2027", "/compare/ebay-vs-etsy-40"]) {
    await page.setViewportSize({ width: 360, height: 844 });
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.goto("/changelog", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Fee changelog" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Shopify US 2027 fee verification" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Etsy US 2026 fee verification" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Shopify pricing" })).toHaveAttribute(
    "href",
    "https://www.shopify.com/pricing",
  );
  await expect(page.getByRole("heading", { name: "Watches category coverage across US marketplaces" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Etsy Fees and Payments Policy" })).toHaveAttribute(
    "href",
    "https://www.etsy.com/legal/fees",
  );
  await expect(page.getByRole("heading", { name: "eBay US 2026 fee verification" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jewelry category coverage across US marketplaces" })).toBeVisible();
  await expect(page.getByText("Verified unchanged", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /eBay US selling fees/ }).first()).toHaveAttribute(
    "href",
    "https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822",
  );
  await expect(
    page.getByRole("link", { name: /Amazon selling plans and referral fees/ }).first(),
  ).toHaveAttribute("href", "https://sell.amazon.com/pricing");
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByLabel("Item price").fill("400");
  await page.getByLabel("Product category").selectOption("jewelry");
  await expect(page.locator("button.channelRow").filter({ hasText: "Amazon" })).toContainText("$57.50");
  await expect(page.locator("button.channelRow").filter({ hasText: "Walmart" })).toContainText("$57.50");
  await page.goto("/compare/amazon-vs-tiktok-shop-25-2027", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Amazon vs TikTok Shop fees on a \$25 item \(2027\)/ })).toBeVisible();
  await expect(page.locator("table").first()).toContainText("$3.75");
  await expect(page.locator("table").first()).toContainText("$1.50");
  await expect(page.locator("table").first()).toContainText("n/a");
  await expect(page.locator("table").first()).toContainText("Bundled");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await page.getByRole("link", { name: /Open calculator/ }).click();
  await expect(page.getByLabel("Item price")).toHaveValue("25");
  await expect(page.getByLabel("Product category")).toHaveValue("kitchen");
  await page.goto("/compare/amazon-vs-tiktok-shop-25", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Amazon US vs TikTok Shop US Seller Fees/ })).toBeVisible();
  await expect(page.getByText("Executive summary")).toBeVisible();
  await expect(page.getByText("Not modeled").first()).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await page.goto("/compare/ebay-vs-etsy-40", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /eBay US vs Etsy US Seller Fees/ })).toBeVisible();
  await expect(page.getByText("Executive summary")).toBeVisible();
  await expect(page.locator("table").first()).toContainText("$5.84");
  await expect(page.locator("table").first()).toContainText("$4.25");
  await expect(page.getByText("Not published").first()).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  const llms = await page.request.get("/llms.txt");
  expect(llms.ok()).toBeTruthy();
  expect(await llms.text()).toContain("/compare/ebay-vs-etsy-40");
  await page.goto("/guides/jewelry-seller-fees-2026", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: /How much do marketplaces charge to sell jewelry/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jewelry fees on a $400.00 sale" })).toBeVisible();
  await expect(page.locator("table").nth(2)).toContainText("$57.50");
  await expect(page.locator("table").nth(2)).toContainText("$60.40");
  await expect(page.getByText("Not published").first()).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await expect(page.locator("#main").getByRole("link", { name: "MarketplaceBeta" })).toHaveAttribute(
    "href",
    "https://marketplacebeta.com",
  );
});
test("Chart and table share live assumptions, the metric selector and unknown costs", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const rows = page.locator("button.channelRow");
  await rows.first().locator(".orderBar").hover();
  await expect(rows.first().locator(".orderAmounts")).toContainText("$13.75");
  await page.getByRole("button", { name: "Chart view" }).click();
  await expect(page.locator(".chartMode .valueBar")).toHaveCount(6);
  await expect(rows.first()).toContainText("$24.78");
  await page.getByLabel("Sort channels").selectOption("margin");
  await expect(rows.first()).toContainText("61.97%");
  await page.getByLabel("Ad spend").fill("40");
  await expect(page.locator(".valueBar .negative")).toHaveCount(6);
  await page.getByLabel("Ad spend").fill("");
  await expect(page.locator(".valueBar b")).toHaveCount(0);
  await page.getByLabel("Sort channels").selectOption("fees");
  await expect(rows.first()).toContainText("$1.46");
  await page.getByRole("button", { name: "Table view" }).click();
  await expect(page.getByLabel("Ad spend")).toHaveValue("");
  await expect(page.getByLabel("Sort channels")).toHaveValue("fees");
  const launcher = page.getByRole("button", { name: "Open Commerce Intelligence" });
  await launcher.click();
  await expect(page.getByRole("link", { name: /MarketplaceBeta Marketplace research/ })).toHaveAttribute(
    "href",
    "https://marketplacebeta.com/intelligence",
  );
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await expect(launcher).toHaveAttribute("aria-expanded", "false");
});

test("Compact widths keep chart controls, catalog totals and long identifiers on screen", async ({
  page,
}) => {
  const fits = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByLabel("Item price").fill("1000000");
  for (const width of [320, 390, 800, 820, 1001, 1165, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await fits();
    await page.getByRole("button", { name: "Chart view" }).click();
    await fits();
    await page.getByRole("button", { name: "Table view" }).click();
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/amazon-2027", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Try sample catalog" }).click();
  await expect(page.locator(".impactStats")).toBeInViewport();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  const sample = await download(page, "Download sample CSV");
  const longSku = "SKU-" + "A".repeat(110);
  await page
    .getByLabel("Upload SKU file")
    .setInputFiles({
      name: "catalog.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(sample.replace("DESK-01", longSku)),
    });
  await expect(page.getByText(longSku)).toBeVisible();
  await fits();
  await page.getByText(longSku).click();
  await fits();
});
