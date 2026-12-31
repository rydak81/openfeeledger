import {
  FEE_SCHEMA_VERSION,
  validateObservation,
  type ObservationBasis,
  type RightsStatus,
} from "./observation-schema.ts";

export interface FeeTier {
  upTo: number | null;
  pct: number;
}

export interface FeeCategory {
  slug: string;
  label: string;
  comparableKey: string;
  referralPct: number;
  minFee: number | null;
  tierMode: "flat" | "whole" | "marginal";
  tiers: FeeTier[] | null;
  note?: string;
}

export interface ShopifyPlan {
  label: string;
  monthlyUsd: number;
  annualMonthlyUsd: number;
  cardPct: number;
  cardFlat: number;
  thirdPartyPct: number;
}

export interface MarketplaceSchedule {
  slug: string;
  name: string;
  shortName: string;
  rightsStatus: RightsStatus;
  basis: ObservationBasis;
  sourceUrl: string;
  verifiedAt: string;
  feeName: string;
  feeBaseIncludesShipping: boolean;
  accountFeeMonthly: number | null;
  accountFeeNote?: string;
  perOrderFee: number | null;
  smallOrderFee: { upTo: number; amount: number } | null;
  listingFee: number | null;
  paymentProcessingPct: number | null;
  paymentProcessingFlat: number | null;
  paymentProcessingNote?: string;
  offsiteAds?: { under10kPct: number; over10kPct: number; capUsd: number };
  plans?: Record<"basic" | "grow" | "advanced", ShopifyPlan>;
  fulfillmentProgram?: string | null;
  fulfillmentFeeDefault: number | null;
  fulfillmentFeeState: "unavailable" | "success";
  fulfillmentFeeNote?: string;
  highValuePromotion?: {
    start: string;
    end: string;
    timeZone: string;
    excessPct: number;
    groups: { key: string; category: string; threshold: number; label: string }[];
  };
  categories: FeeCategory[];
}

export interface FeeDataset {
  schemaVersion: string;
  datasetVersion: string;
  generatedAt: string;
  currency: "USD";
  region: "US";
  marketplaces: MarketplaceSchedule[];
}

import { bps, cents, charge, dollars, roundRate, asPercent } from "./money.ts";
import {
  feesQuery,
  marginQuery,
  comparisonQuery,
  targetQuery,
  type ComparisonInput,
  type MarginInput,
} from "./inputs.ts";
export type { MarginInput, ComparisonInput } from "./inputs.ts";

function referralCents(category: FeeCategory, base: number) {
  const { tiers, tierMode } = category;
  let numerator = base * bps(category.referralPct);
  if (tiers && tierMode !== "flat") {
    let previous = 0;
    numerator = 0;
    for (const tier of tiers) {
      const cap = tier.upTo === null ? base : cents(tier.upTo);
      if (tierMode === "whole") {
        if (base <= cap) {
          numerator = base * bps(tier.pct);
          break;
        }
      } else {
        numerator += (Math.min(base, cap) - previous) * bps(tier.pct);
        if (base <= cap) break;
        previous = cap;
      }
    }
  }
  return Math.max(cents(category.minFee ?? 0), roundRate(numerator));
}
export function computeTieredReferralFee(category: FeeCategory, feeBase: number) {
  return feeBase <= 0 ? 0 : dollars(referralCents(category, cents(feeBase)));
}

function findCategory(m: MarketplaceSchedule, key: string) {
  return m.categories.find((c) => c.slug === key || c.comparableKey === key);
}

function schedule(dataset: FeeDataset, slug: string) {
  const m = dataset.marketplaces.find((s) => s.slug === slug);
  if (!m) throw new Error("Unknown marketplace");
  if (m.rightsStatus !== "confirmed") throw new Error("Restricted fee schedule");
  return m;
}

export function getFees(dataset: FeeDataset, opts: { marketplace?: string; category?: string } = {}) {
  const { marketplace, category } = feesQuery.parse(opts);
  const marketplaces = dataset.marketplaces
    .filter((m) => !marketplace || marketplace === m.slug)
    .map((m) => {
      const source = schedule(dataset, m.slug);
      return {
        ...source,
        categories: category
          ? m.categories.filter((c) => c.slug === category || c.comparableKey === category)
          : m.categories,
      };
    })
    .filter((m) => m.categories.length);
  if (!marketplaces.length)
    throw new Error("Unknown category. Call get_fees without a category for valid keys.");
  return { datasetVersion: dataset.datasetVersion, currency: dataset.currency, marketplaces };
}

export function listSources(dataset: FeeDataset, opts: { marketplace?: string } = {}) {
  const marketplace = feesQuery.shape.marketplace.parse(opts.marketplace);
  const marketplaces = dataset.marketplaces
    .filter((m) => !marketplace || m.slug === marketplace)
    .map((m) => ({
      slug: m.slug,
      name: m.name,
      sourceUrl: m.sourceUrl,
      verifiedAt: m.verifiedAt,
      fulfillmentFeeDefault: m.fulfillmentFeeDefault,
      fulfillmentFeeState: m.fulfillmentFeeState,
    }));
  if (!marketplaces.length) throw new Error("Unknown marketplace. Call list_sources without a filter.");
  return { datasetVersion: dataset.datasetVersion, currency: dataset.currency, marketplaces };
}

function quote(
  dataset: FeeDataset,
  m: MarketplaceSchedule,
  input: MarginInput,
  category: FeeCategory,
  approximate = false,
) {
  const warnings: string[] = [];
  if (approximate)
    warnings.push("No direct category match. Using " + category.label + " as an approximation.");
  if (category.note) warnings.push(category.note);
  const gross = cents(input.salePrice) + cents(input.buyerShipping ?? 0);
  const base = m.feeBaseIncludesShipping ? gross : cents(input.salePrice);
  const tax = cents(input.salesTax ?? 0);
  const feeBase = base + (m.slug === "ebay" ? tax : 0);
  let referral = referralCents(category, feeBase);
  const perOrder = cents(
    m.smallOrderFee && feeBase <= cents(m.smallOrderFee.upTo) ? m.smallOrderFee.amount : (m.perOrderFee ?? 0),
  );
  const listing = cents(m.listingFee ?? 0);
  let processing: number | null = 0;
  let planAllocation = 0;
  let ads = 0;
  const missing: string[] = [];
  if (m.plans) {
    const plan = m.plans[input.shopifyPlan ?? "basic"];
    if (input.shopifyThirdPartyGateway) {
      referral += charge(base + tax, plan.thirdPartyPct);
      processing = input.gatewayFee == null ? null : cents(input.gatewayFee);
      if (processing === null) {
        missing.push("gatewayFee");
        warnings.push("External processor charge unknown. Fee totals are incomplete.");
      }
    } else {
      if (input.gatewayFee != null) throw new Error("Gateway fee requires an external gateway");
      processing = charge(base + tax, plan.cardPct) + cents(plan.cardFlat);
    }
    if (input.shopifyMonthlyOrders)
      planAllocation = Math.round(cents(plan.monthlyUsd) / input.shopifyMonthlyOrders);
    else
      warnings.push(
        "Monthly " + plan.label + " plan excluded. Enter Shopify orders per month to allocate it.",
      );
  } else if (m.paymentProcessingPct !== null || m.paymentProcessingFlat !== null) {
    processing =
      charge(base + (m.slug === "etsy" ? tax : 0), m.paymentProcessingPct ?? 0) +
      cents(m.paymentProcessingFlat ?? 0);
  }
  if (m.offsiteAds && input.etsyOffsiteAds && input.etsyOffsiteAds !== "none") {
    const rate = input.etsyOffsiteAds === "over10k" ? m.offsiteAds.over10kPct : m.offsiteAds.under10kPct;
    ads = Math.min(cents(m.offsiteAds.capUsd), charge(base, rate));
  }
  if (m.slug === "amazon")
    warnings.push(
      "Professional plan assumed. Subscription and storage excluded. Enter fulfillment separately.",
    );
  if (m.slug === "ebay" && input.salesTax === undefined)
    warnings.push("Buyer tax omitted. It can change both eBay fees.");
  const promo = m.highValuePromotion;
  if (promo) {
    const date = input.saleDate;
    const group = promo.groups.find((g) => g.key === input.tiktokPromotion);
    if (input.tiktokPromotion && (!group || !date || group.category !== category.comparableKey))
      throw new Error("Confirm the TikTok category and fee date for this promotion.");
    if (group && date && date >= promo.start && date <= promo.end) {
      const threshold = cents(group.threshold);
      referral = roundRate(
        Math.min(threshold, base) * bps(category.referralPct) +
          Math.max(0, base - threshold) * bps(promo.excessPct),
      );
      warnings.push("Eligible high-value schedule applied using your confirmed category and date.");
    } else if (!date || (date >= promo.start && date <= promo.end)) {
      warnings.push(
        "Base rate only. Eligible high-value items may qualify for 2.9% above a threshold from " +
          promo.start +
          " to " +
          promo.end +
          ".",
      );
    } else warnings.push("Base rate only. Fee date outside the high-value promotion.");
  }
  let knownCosts = 0;
  for (const field of ["cogs", "fulfillmentCost", "adSpend"] as const) {
    const amount = input[field];
    if (amount == null) missing.push(field);
    else knownCosts += cents(amount);
  }
  const knownFees = referral + perOrder + listing + (processing ?? 0) + ads + planAllocation;
  const fees = processing === null ? null : dollars(knownFees);
  const contribution = gross - knownFees - knownCosts;
  const profit = missing.length ? null : dollars(contribution);
  const calculatedAt = new Date().toISOString();
  const metrics: [string, number | null][] = [
    ["marketplace_fee_total", fees],
    ["fulfillment_cost", input.fulfillmentCost ?? null],
    ["net_profit", profit],
  ];
  const observations = metrics.map(([metric, value]) =>
    validateObservation({
      schemaVersion: FEE_SCHEMA_VERSION,
      platform: m.name,
      entityId: "scenario:" + m.slug + ":" + category.slug,
      metric,
      value,
      unit: "USD/order",
      observedAt: calculatedAt,
      basis: metric === "fulfillment_cost" ? "user_supplied" : "estimated",
      sourceId: metric === "fulfillment_cost" ? "scenario:input" : "openfeeledger:estimate",
      sourceState: value === null ? "unavailable" : "success",
      rightsStatus: "unknown",
    }),
  );
  return {
    marketplace: m.slug,
    marketplaceName: m.name,
    shortName: m.shortName,
    categorySlug: category.slug,
    categoryLabel: category.label,
    approximateCategory: approximate,
    currency: dataset.currency,
    datasetVersion: dataset.datasetVersion,
    formulaVersion: "2.0.0",
    basis: "estimated" as const,
    calculatedAt,
    sourceUrl: m.sourceUrl,
    verifiedAt: m.verifiedAt,
    rightsStatus: m.rightsStatus,
    grossRevenue: dollars(gross),
    feeBase: dollars(feeBase),
    referralFee: dollars(referral),
    perOrderFee: dollars(perOrder),
    listingFee: dollars(listing),
    paymentProcessingFee: processing === null ? null : dollars(processing),
    offsiteAdsFee: dollars(ads),
    planPerOrder: dollars(planAllocation),
    totalMarketplaceFees: fees,
    knownMarketplaceFees: dollars(knownFees),
    effectiveFeeRatePct: fees === null ? null : asPercent(knownFees, gross),
    cogs: input.cogs ?? null,
    fulfillmentCost: input.fulfillmentCost ?? null,
    adSpend: input.adSpend ?? null,
    netAfterMarketplaceFees: fees === null ? null : dollars(gross - knownFees),
    netProfit: profit,
    netMarginPct: profit === null ? null : asPercent(contribution, gross),
    contributionBeforeUnconfirmed: dollars(contribution),
    unconfirmedFields: missing,
    warnings,
    observations,
  };
}
export type FeeBreakdown = ReturnType<typeof quote>;

export function calculateMargin(dataset: FeeDataset, raw: MarginInput): FeeBreakdown {
  const input = marginQuery.parse(raw);
  const m = schedule(dataset, input.marketplace);
  const category = findCategory(m, input.category ?? "general");
  if (!category) throw new Error("Unknown category. Call get_fees for supported category keys.");
  return quote(dataset, m, input, category);
}

export function compareMarketplaces(dataset: FeeDataset, raw: ComparisonInput): FeeBreakdown[] {
  const { overrides, ...input } = comparisonQuery.parse(raw);
  const key = input.category ?? "general";
  if (!dataset.marketplaces.some((m) => m.categories.some((c) => c.comparableKey === key)))
    throw new Error("Select a comparableKey from get_fees.");
  return dataset.marketplaces
    .map((m) => {
      const channel = marginQuery.shape.marketplace.parse(m.slug);
      const match = m.categories.find((c) => c.comparableKey === key);
      const chosen = match ?? findCategory(m, "general");
      if (!chosen) throw new Error("No general rate available for " + m.name);
      return quote(
        dataset,
        schedule(dataset, channel),
        { ...input, ...overrides?.[channel], marketplace: channel },
        chosen,
        !match && m.slug !== "shopify" && m.slug !== "etsy",
      );
    })
    .sort((a, b) => (a.totalMarketplaceFees ?? Infinity) - (b.totalMarketplaceFees ?? Infinity));
}

// All modeled schedules have non-decreasing dollar fees, including whole-price
// jumps. At each price, today's fees give a lower bound for the next candidate.
// Requote at each step so a jump can never leave the recommendation below target.
export function targetPrice(dataset: FeeDataset, raw: MarginInput & { targetMarginPct: number }) {
  const { targetMarginPct, ...input } = targetQuery.parse(raw);
  const current = calculateMargin(dataset, input);
  const common = {
    targetMarginPct,
    marketplace: current.marketplace,
    currency: "USD",
    basis: "estimated",
    datasetVersion: dataset.datasetVersion,
  };
  if (current.netProfit === null)
    return { ...common, price: null, reason: "Missing " + current.unconfirmedFields.join(", ") };
  const cost = cents(input.cogs!) + cents(input.fulfillmentCost!) + cents(input.adSpend!);
  const shipping = cents(input.buyerShipping ?? 0);
  const remaining = 10000 - bps(targetMarginPct);
  let price = cents(input.salePrice);
  let estimate = current;
  for (let i = 0; i < 256; i++) {
    const next = Math.ceil(((cost + cents(estimate.totalMarketplaceFees!)) * 10000) / remaining) - shipping;
    if (next <= price)
      return {
        ...common,
        price: dollars(price),
        reason: "At or above current price. All fixed amounts and order assumptions held constant.",
      };
    if (next > 1e8) break;
    price = next;
    estimate = calculateMargin(dataset, { ...input, salePrice: dollars(price) });
  }
  return { ...common, price: null, reason: "No verified price within calculation limits" };
}
