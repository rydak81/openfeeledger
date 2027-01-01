import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { handleMcp } from "./http.ts";
import { sample } from "../../fee-engine/src/impact.ts";

const order = { marketplace: "amazon", salePrice: 40, cogs: 10, fulfillmentCost: 5.5, adSpend: 0 };
test("Official client negotiates stdio, pings, discovers and calls all six tools", async (t) => {
  const client = new Client({ name: "integration-test", version: "1" });
  t.after(() => client.close());
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("./server.ts", import.meta.url))],
    }),
  );
  assert.equal(client.getServerVersion()?.name, "openfeeledger-mcp");
  assert.deepEqual(await client.ping(), {});
  const { tools } = await client.listTools();
  assert.deepEqual(
    tools.map((t) => t.name),
    [
      "get_fees",
      "list_sources",
      "calculate_margin",
      "compare_marketplaces",
      "calculate_target_price",
      "analyze_fee_changes",
    ],
  );
  assert.ok(tools.every((tool) => tool.annotations?.readOnlyHint && tool.outputSchema));
  async function call(name: string, args: Record<string, unknown>) {
    const response = await client.callTool({ name, arguments: args });
    assert.ok(!response.isError, JSON.stringify(response.content));
    const text = (response.content as { text: string }[])[0].text;
    const data = JSON.parse(text);
    assert.deepEqual(response.structuredContent, data);
    return data;
  }
  assert.equal((await call("get_fees", {})).marketplaces.length, 6);
  const sources = await call("list_sources", {});
  assert.equal(sources.marketplaces.length, 6);
  const etsy = sources.marketplaces.find((m: { slug: string }) => m.slug === "etsy");
  assert.equal(etsy.verifiedAt, "2026-12-29");
  assert.equal(etsy.sourceUrl, "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy");
  assert.equal(etsy.fulfillmentFeeDefault, null);
  const shopify = sources.marketplaces.find((m: { slug: string }) => m.slug === "shopify");
  assert.equal(shopify.verifiedAt, "2027-01-01");
  assert.equal(shopify.sourceUrl, "https://www.shopify.com/pricing");
  assert.equal((await call("list_sources", { marketplace: "amazon" })).marketplaces.length, 1);
  assert.ok((await client.callTool({ name: "list_sources", arguments: { marketplace: "amazon-us" } })).isError);
  const margin = await call("calculate_margin", order);
  assert.equal(margin.totalMarketplaceFees, 6);
  assert.equal(margin.netProfit, 18.5);
  assert.equal((await call("calculate_margin", { ...order, fulfillmentCost: null })).netProfit, null);
  const comparison = await call("compare_marketplaces", {
    salePrice: 40,
    overrides: { amazon: { cogs: 12 } },
  });
  assert.equal(comparison.results.length, 6);
  assert.equal(comparison.results.find((r: { marketplace: string }) => r.marketplace === "amazon").cogs, 12);
  assert.equal(
    (await call("calculate_target_price", { ...order, salePrice: 25, adSpend: 1, targetMarginPct: 20 }))
      .price,
    25.39,
  );
  assert.equal((await call("analyze_fee_changes", { rows: sample })).summary.monthlyChange, -121.25);
  const jewelryFees = await call("get_fees", { category: "jewelry" });
  assert.deepEqual(
    jewelryFees.marketplaces.map((m: { slug: string }) => m.slug).sort(),
    ["amazon", "ebay", "etsy", "tiktok-shop", "walmart"],
  );
  assert.ok(
    jewelryFees.marketplaces.every(
      (m: { categories: { comparableKey: string }[] }) =>
        m.categories.length === 1 && m.categories[0].comparableKey === "jewelry",
    ),
  );
  for (const salePrice of [100, 400]) {
    const jewelry = await call("compare_marketplaces", { category: "jewelry", salePrice });
    assert.equal(jewelry.results.length, 6);
    for (const slug of ["amazon", "walmart", "ebay", "tiktok-shop", "etsy"]) {
      const row = jewelry.results.find((r: { marketplace: string }) => r.marketplace === slug);
      assert.equal(row.approximateCategory, false, slug + " jewelry at $" + salePrice);
    }
    const amazon = jewelry.results.find((r: { marketplace: string }) => r.marketplace === "amazon");
    const walmart = jewelry.results.find((r: { marketplace: string }) => r.marketplace === "walmart");
    const ebay = jewelry.results.find((r: { marketplace: string }) => r.marketplace === "ebay");
    assert.equal(amazon.referralFee, salePrice === 100 ? 20 : 57.5);
    assert.equal(walmart.referralFee, salePrice === 100 ? 20 : 57.5);
    assert.equal(ebay.referralFee, salePrice === 100 ? 15 : 60);
  }
  const watches = await call("compare_marketplaces", { category: "watches", salePrice: 2000 });
  for (const slug of ["amazon", "walmart", "ebay", "tiktok-shop", "etsy"]) {
    const row = watches.results.find((r: { marketplace: string }) => r.marketplace === slug);
    assert.equal(row.approximateCategory, false, slug + " watches");
  }
  assert.equal(watches.results.find((r: { marketplace: string }) => r.marketplace === "amazon").referralFee, 255);
  assert.equal(watches.results.find((r: { marketplace: string }) => r.marketplace === "walmart").referralFee, 240);
  for (const args of [
    { ...order, cogs: -2 },
    { ...order, cogs: "10" },
    { ...order, category: "unknown" },
    { ...order, typo: 1 },
  ]) {
    assert.ok((await client.callTool({ name: "calculate_margin", arguments: args })).isError);
  }
  assert.ok(
    (await client.callTool({ name: "analyze_fee_changes", arguments: { rows: Array(101).fill(sample[0]) } }))
      .isError,
  );
});
function request(body: string, origin?: string) {
  return handleMcp(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(origin ? { origin } : {}),
      },
      body,
    }),
  );
}
test("HTTP MCP returns typed results with no caching and refuses disallowed requests", async () => {
  const msg = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "calculate_margin", arguments: order },
  });
  const res = await request(msg);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal((await res.json()).result.structuredContent.netProfit, 18.5);
  assert.equal((await request(msg, "https://unrelated.example")).status, 403);
  assert.equal((await request("x".repeat(256 * 1024 + 1))).status, 413);
  assert.equal((await request("{")).status, 400);
});
