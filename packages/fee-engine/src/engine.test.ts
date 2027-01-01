import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculateMargin,
  compareMarketplaces,
  getFees,
  validateObservation,
  type FeeDataset,
} from "./index.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataset: FeeDataset = JSON.parse(
  readFileSync(resolve(__dirname, "../../../data/fees-us-2026.json"), "utf8"),
);

test("dataset covers all 6 required US marketplaces with official source URLs and verified dates", () => {
  const slugs = dataset.marketplaces.map((m) => m.slug).sort();
  assert.deepEqual(slugs, ["amazon", "ebay", "etsy", "shopify", "tiktok-shop", "walmart"]);
  for (const m of dataset.marketplaces) {
    assert.match(m.sourceUrl, /^https:\/\//);
    assert.match(m.verifiedAt, /^202[67]-\d{2}-\d{2}$/);
    assert.ok(m.categories.length > 0);
    assert.equal(m.fulfillmentFeeDefault, null);
    assert.equal(m.fulfillmentFeeState, "unavailable");
  }
});

test("Amazon US flat 15%, whole-tier Clothing, and marginal Furniture fees", () => {
  const flat = calculateMargin(dataset, {
    marketplace: "amazon",
    category: "everything-else",
    salePrice: 40,
    cogs: 10,
    fulfillmentCost: 5.5,
    adSpend: 0,
  });
  assert.equal(flat.referralFee, 6.0);
  assert.equal(flat.totalMarketplaceFees, 6.0);
  assert.equal(flat.netProfit, 18.5);
  assert.equal(flat.netMarginPct, 46.25);

  const apparel15 = calculateMargin(dataset, {
    marketplace: "amazon",
    category: "clothing-accessories",
    salePrice: 15,
  });
  assert.equal(apparel15.referralFee, 0.75);
  const apparel25 = calculateMargin(dataset, {
    marketplace: "amazon",
    category: "clothing-accessories",
    salePrice: 25,
  });
  assert.equal(apparel25.referralFee, 4.25);

  const furn = calculateMargin(dataset, { marketplace: "amazon", category: "furniture", salePrice: 300 });
  assert.equal(furn.referralFee, 40.0);

  const minFee = calculateMargin(dataset, {
    marketplace: "amazon",
    category: "everything-else",
    salePrice: 1,
  });
  assert.equal(minFee.referralFee, 0.3);
});

test("Watches use verified marketplace schedules, including the Amazon worked examples", () => {
  const fees = getFees(dataset, { category: "watches" });
  assert.deepEqual(
    fees.marketplaces.map((m) => m.slug).sort(),
    ["amazon", "ebay", "etsy", "tiktok-shop", "walmart"],
  );
  const cases = [
    ["amazon", 8, 1.28],
    ["amazon", 1500, 240],
    ["amazon", 7000, 405],
    ["walmart", 1500, 225],
    ["walmart", 2000, 240],
    ["ebay", 1000, 150],
    ["tiktok-shop", 400, 24],
    ["etsy", 400, 26],
  ] as const;
  for (const [marketplace, salePrice, referralFee] of cases) {
    const row = calculateMargin(dataset, { marketplace, category: "watches", salePrice });
    assert.equal(row.referralFee, referralFee, marketplace + " watches at $" + salePrice);
    assert.equal(row.approximateCategory, false);
  }
  const compared = compareMarketplaces(dataset, { category: "watches", salePrice: 2000 });
  assert.equal(compared.find((row) => row.marketplace === "amazon")?.referralFee, 255);
  assert.equal(compared.find((row) => row.marketplace === "walmart")?.referralFee, 240);
  assert.equal(compared.find((row) => row.marketplace === "ebay")?.approximateCategory, false);
  assert.equal(compared.find((row) => row.marketplace === "shopify")?.approximateCategory, false);
});

test("Jewelry quotes at $50, $250, and $400 use the verified category schedules", () => {
  const cases = [
    ["amazon", "jewelry", 50, 10, 10],
    ["amazon", "jewelry", 250, 50, 50],
    ["amazon", "jewelry", 400, 57.5, 57.5],
    ["walmart", "jewelry-precious-metals", 400, 57.5, 57.5],
    ["ebay", "jewelry", 400, 60, 60.4],
    ["tiktok-shop", "jewelry", 400, 24, 24],
    ["etsy", "jewelry", 400, 26, 38.45],
  ] as const;
  for (const [marketplace, category, salePrice, referralFee, totalMarketplaceFees] of cases) {
    const row = calculateMargin(dataset, {
      marketplace,
      category,
      salePrice,
      cogs: null,
      fulfillmentCost: null,
      adSpend: null,
    });
    assert.equal(row.referralFee, referralFee);
    assert.equal(row.totalMarketplaceFees, totalMarketplaceFees);
    assert.equal(row.netProfit, null);
    assert.equal(row.approximateCategory, false);
  }
});

test("eBay US per-order threshold ($0.30 <= $10, $0.40 > $10) and marginal tiers", () => {
  const small = calculateMargin(dataset, { marketplace: "ebay", category: "most-categories", salePrice: 10 });
  assert.equal(small.perOrderFee, 0.3);
  assert.equal(small.referralFee, 1.36);
  assert.equal(small.totalMarketplaceFees, 1.66);

  const over10 = calculateMargin(dataset, {
    marketplace: "ebay",
    category: "most-categories",
    salePrice: 50,
  });
  assert.equal(over10.perOrderFee, 0.4);
  assert.equal(over10.referralFee, 6.8);
  assert.equal(over10.totalMarketplaceFees, 7.2);
});

test("Etsy US stacks 6.5% transaction, $0.20 listing, 3%+$0.25 processing, and $100-capped Offsite Ads", () => {
  const standard = calculateMargin(dataset, { marketplace: "etsy", salePrice: 20 });
  assert.equal(standard.referralFee, 1.3);
  assert.equal(standard.listingFee, 0.2);
  assert.equal(standard.paymentProcessingFee, 0.85);
  assert.equal(standard.offsiteAdsFee, 0);
  assert.equal(standard.totalMarketplaceFees, 2.35);

  const cappedAds = calculateMargin(dataset, {
    marketplace: "etsy",
    salePrice: 1000,
    etsyOffsiteAds: "under10k",
  });
  assert.equal(cappedAds.offsiteAdsFee, 100.0);
});

test("Shopify US plan rates (Basic 2.9%+$0.30, Grow 2.7%+$0.30, Advanced 2.5%+$0.30) and 3rd-party gateway", () => {
  const basic = calculateMargin(dataset, { marketplace: "shopify", salePrice: 100, shopifyPlan: "basic" });
  assert.equal(basic.referralFee, 0);
  assert.equal(basic.paymentProcessingFee, 3.2);

  const basic3p = calculateMargin(dataset, {
    marketplace: "shopify",
    salePrice: 100,
    shopifyPlan: "basic",
    shopifyThirdPartyGateway: true,
    gatewayFee: 3.2,
  });
  assert.equal(basic3p.referralFee, 2.0);
  assert.equal(basic3p.totalMarketplaceFees, 5.2);
});

test("TikTok Shop US 6% standard / 5% pre-owned and Walmart US 15% general / 5% apparel <= $15", () => {
  const tt = calculateMargin(dataset, {
    marketplace: "tiktok-shop",
    category: "home-supplies",
    salePrice: 50,
  });
  assert.equal(tt.totalMarketplaceFees, 3.0);

  const ttPre = calculateMargin(dataset, {
    marketplace: "tiktok-shop",
    category: "pre-owned",
    salePrice: 100,
  });
  assert.equal(ttPre.totalMarketplaceFees, 5.0);

  const wmApparel = calculateMargin(dataset, {
    marketplace: "walmart",
    category: "apparel-accessories",
    salePrice: 14,
  });
  assert.equal(wmApparel.totalMarketplaceFees, 0.7);
});

test("strict null preservation: unconfirmed costs stay null and NEVER become 0", () => {
  const partial = calculateMargin(dataset, {
    marketplace: "amazon",
    category: "everything-else",
    salePrice: 25,
    cogs: 4.25,
    fulfillmentCost: null,
  });
  assert.equal(partial.fulfillmentCost, null);
  assert.equal(partial.netProfit, null);
  assert.equal(partial.netMarginPct, null);
  assert.ok(partial.unconfirmedFields.includes("fulfillmentCost"));

  assert.throws(() =>
    validateObservation({
      schemaVersion: "1.0.0",
      platform: "Amazon US",
      entityId: "sku:test",
      metric: "fulfillment_cost",
      value: 0,
      unit: "USD/order",
      observedAt: "2026-12-18T16:30:00.000Z",
      basis: "official_published",
      sourceId: "openfeeledger:amazon",
      sourceState: "unavailable",
      rightsStatus: "confirmed",
    }),
  );
});

test("public getFees returns all 6 marketplace schedules", () => {
  const result = getFees(dataset);
  assert.equal(result.marketplaces.length, 6);
  assert.deepEqual(result.marketplaces.map((m) => m.slug).sort(), [
    "amazon",
    "ebay",
    "etsy",
    "shopify",
    "tiktok-shop",
    "walmart",
  ]);

  const amazon = calculateMargin(dataset, { marketplace: "amazon", salePrice: 25 });
  assert.equal(amazon.marketplace, "amazon");
  assert.ok((amazon.totalMarketplaceFees ?? 0) > 0);
});

test("compareMarketplaces ranks all 6 US marketplaces by lowest total fees", () => {
  const ranked = compareMarketplaces(dataset, {
    category: "general",
    salePrice: 35,
    cogs: 8,
    fulfillmentCost: 4.5,
  });
  assert.equal(ranked.length, 6);
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1].totalMarketplaceFees! <= ranked[i].totalMarketplaceFees!);
  }
  assert.equal(ranked[0].marketplace, "shopify");
  assert.equal(ranked[1].marketplace, "tiktok-shop");
});
