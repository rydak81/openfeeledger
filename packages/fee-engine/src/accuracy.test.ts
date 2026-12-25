import { test } from "node:test";
import assert from "node:assert/strict";
import { DATASET } from "./dataset.ts";
import { calculateMargin, compareMarketplaces, getFees, targetPrice, type MarginInput } from "./engine.ts";
const order = { marketplace: "amazon", salePrice: 25, cogs: 10, fulfillmentCost: 5.5, adSpend: 1 } as const;
const quote = (change: Partial<MarginInput>) => calculateMargin(DATASET, { ...order, ...change });

test("Furniture uses the marginal rate above $200 on Amazon and Walmart", () => {
  for (const marketplace of ["amazon", "walmart"] as const) {
    for (const [salePrice, fee] of [
      [199.99, 30],
      [200, 30],
      [200.04, 30],
      [200.05, 30.01],
      [500, 60],
    ]) {
      assert.equal(quote({ marketplace, category: "furniture", salePrice }).referralFee, fee);
    }
  }
});
test("Exact cent sweep for 15% with half-up rounding", () => {
  for (let i = 200; i <= 10000; i++)
    assert.equal(quote({ salePrice: i / 100 }).referralFee, Math.floor((i * 15 + 50) / 100) / 100);
});
test("Input validation rejects impossible numbers, string costs, unknown keys and explicit category misses", () => {
  for (const change of [
    { salePrice: 0 },
    { salePrice: 0.001 },
    { cogs: -1 },
    { cogs: "8.50" },
    { currency: "GBP" },
    { adspend: 1 },
    { category: "clothing" },
    { fulfillmentCost: NaN },
    { cogs: Infinity },
  ]) {
    assert.throws(() => quote(change as Partial<MarginInput>));
  }
  assert.equal(quote({ category: "apparel", salePrice: 14 }).referralFee, 0.7);
});
test("Missing advertising does not turn into a zero or a published profit observation", () => {
  for (const adSpend of [undefined, null]) {
    const q = quote({ adSpend });
    assert.equal(q.netProfit, null);
    assert.equal(q.netMarginPct, null);
    assert.deepEqual(q.unconfirmedFields, ["adSpend"]);
    assert.equal(q.contributionBeforeUnconfirmed, 5.75);
    const profit = q.observations.find((o) => o.metric === "net_profit")!;
    assert.equal(profit.basis, "estimated");
    assert.equal(profit.sourceState, "unavailable");
    assert.equal(profit.observedAt, q.calculatedAt);
    assert.equal(profit.value, null);
  }
  assert.equal(quote({ adSpend: 0 }).netProfit, 5.75);
});
test("Only applicable fees include buyer tax, seller revenue always excludes tax", () => {
  const ebay = quote({ marketplace: "ebay", salePrice: 10, salesTax: 0.8 });
  assert.equal(ebay.grossRevenue, 10);
  assert.equal(ebay.feeBase, 10.8);
  assert.equal(ebay.totalMarketplaceFees, 1.87);
  const etsy = quote({ marketplace: "etsy", salePrice: 20, salesTax: 1 });
  assert.equal(etsy.paymentProcessingFee, 0.88);
  assert.equal(etsy.referralFee, 1.3);
  assert.equal(quote({ salesTax: 5 }).referralFee, 3.75);
});
test("Shopify external processing is separate, unknown without a price and replaceable with an actual fee", () => {
  const external = { marketplace: "shopify", salePrice: 100, shopifyThirdPartyGateway: true } as const;
  const unknown = quote(external);
  assert.equal(unknown.totalMarketplaceFees, null);
  assert.equal(unknown.netProfit, null);
  assert.equal(unknown.paymentProcessingFee, null);
  assert.deepEqual(unknown.unconfirmedFields, ["gatewayFee"]);
  assert.equal(unknown.knownMarketplaceFees, 2);
  assert.equal(quote({ ...external, gatewayFee: 1.2, shopifyMonthlyOrders: 100 }).totalMarketplaceFees, 3.59);
  assert.equal(
    quote({ marketplace: "shopify", salePrice: 39.99, shopifyPlan: "advanced" }).totalMarketplaceFees,
    1.3,
  );
});
test("TikTok high-value promotion requires confirmation, date and category alignment", () => {
  const input = { marketplace: "tiktok-shop", category: "collectibles", salePrice: 4000 } as const;
  assert.equal(quote(input).referralFee, 240);
  assert.match(quote(input).warnings.join(" "), /Base rate/);
  const item = { ...input, tiktokPromotion: "new-trading-cards" } as const;
  assert.throws(() => quote(item));
  assert.throws(() => quote({ ...item, category: "toys", saleDate: "2026-12-01" }));
  for (const saleDate of ["2026-10-30", "2026-12-31"])
    assert.equal(quote({ ...item, saleDate }).referralFee, 209);
  for (const saleDate of ["2026-10-29", "2027-01-01"])
    assert.equal(quote({ ...item, saleDate }).referralFee, 240);
});
test("Jewelry uses verified marketplace schedules at $100 and above tier thresholds", () => {
  const fees = getFees(DATASET, { category: "jewelry" });
  assert.deepEqual(
    fees.marketplaces.map((m) => m.slug).sort(),
    ["amazon", "ebay", "etsy", "tiktok-shop", "walmart"],
  );
  const cases = [
    ["amazon", 100, 20],
    ["amazon", 400, 57.5],
    ["walmart", 100, 20],
    ["walmart", 400, 57.5],
    ["ebay", 100, 15],
    ["ebay", 400, 60],
    ["tiktok-shop", 100, 6],
    ["tiktok-shop", 400, 24],
    ["etsy", 100, 6.5],
    ["etsy", 400, 26],
  ] as const;
  for (const [marketplace, salePrice, referralFee] of cases) {
    const row = calculateMargin(DATASET, { marketplace, category: "jewelry", salePrice });
    assert.equal(row.referralFee, referralFee, marketplace + " jewelry at $" + salePrice);
    assert.equal(row.approximateCategory, false);
  }
  assert.equal(
    calculateMargin(DATASET, { marketplace: "ebay", category: "jewelry", salePrice: 5000 }).referralFee,
    750,
  );
  assert.equal(
    calculateMargin(DATASET, { marketplace: "ebay", category: "jewelry", salePrice: 5000.01 }).referralFee,
    450,
  );
  const compared = compareMarketplaces(DATASET, { category: "jewelry", salePrice: 100 });
  for (const slug of ["amazon", "walmart", "ebay", "tiktok-shop", "etsy"]) {
    assert.equal(compared.find((row) => row.marketplace === slug)?.approximateCategory, false);
  }
  const high = compareMarketplaces(DATASET, { category: "jewelry", salePrice: 400 });
  assert.equal(high.find((row) => row.marketplace === "amazon")?.referralFee, 57.5);
  assert.equal(high.find((row) => row.marketplace === "walmart")?.referralFee, 57.5);
  assert.equal(high.find((row) => row.marketplace === "ebay")?.referralFee, 60);
  assert.equal(high.find((row) => row.marketplace === "tiktok-shop")?.approximateCategory, false);
});
test("Channel overrides are isolated and missing category matches are flagged", () => {
  const rows = compareMarketplaces(DATASET, {
    salePrice: 25,
    cogs: 10,
    fulfillmentCost: 5.5,
    adSpend: 0,
    category: "furniture",
    overrides: { amazon: { adSpend: 1 }, walmart: { cogs: null } },
  });
  assert.equal(rows.find((r) => r.marketplace === "amazon")?.netProfit, 4.75);
  assert.equal(rows.find((r) => r.marketplace === "walmart")?.netProfit, null);
  assert.equal(rows.find((r) => r.marketplace === "ebay")?.approximateCategory, true);
  assert.equal(rows.find((r) => r.marketplace === "ebay")?.adSpend, 0);
});
test("Target price requotes after whole-rate tier changes and refuses unknown costs", () => {
  assert.equal(targetPrice(DATASET, { ...order, targetMarginPct: 20 }).price, 25.39);
  assert.equal(targetPrice(DATASET, { ...order, adSpend: null, targetMarginPct: 20 }).price, null);
  const input = { ...order, category: "apparel", salePrice: 14 };
  const solution = targetPrice(DATASET, { ...input, targetMarginPct: 20 }).price!;
  assert.ok(solution > 20);
  const meets = (salePrice: number) =>
    Math.round(quote({ ...input, salePrice }).netProfit! * 100) * 5 >= Math.round(salePrice * 100);
  assert.ok(meets(solution));
  assert.ok(!meets((Math.round(solution * 100) - 1) / 100));
});
