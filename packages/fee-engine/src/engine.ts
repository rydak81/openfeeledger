import {
  FEE_SCHEMA_VERSION,
  validateObservation,
  type FeeObservation,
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

export interface MarginInput {
  marketplace: string;
  category?: string;
  salePrice: number;
  buyerShipping?: number;
  /** Product cost of goods sold. Null when unknown (never coerced to 0). */
  cogs?: number | null;
  /** Seller-paid shipping or fulfillment cost (e.g. FBA/WFS/USPS). Null when unknown. */
  fulfillmentCost?: number | null;
  /** Optional ad spend per unit. Null when unknown. */
  adSpend?: number | null;
  /** Etsy Offsite Ads mode: none | under10k (15%) | over10k (12%). */
  etsyOffsiteAds?: "none" | "under10k" | "over10k";
  /** Shopify plan tier and whether using a 3rd-party payment gateway. */
  shopifyPlan?: "basic" | "grow" | "advanced";
  shopifyThirdPartyGateway?: boolean;
}

export interface FeeBreakdown {
  marketplace: string;
  marketplaceName: string;
  categorySlug: string;
  categoryLabel: string;
  rightsStatus: RightsStatus;
  sourceUrl: string;
  verifiedAt: string;
  grossRevenue: number;
  feeBase: number;
  referralFee: number;
  perOrderFee: number;
  listingFee: number;
  paymentProcessingFee: number;
  offsiteAdsFee: number;
  totalMarketplaceFees: number;
  effectiveFeeRatePct: number;
  /** Preserves null when COGS or fulfillmentCost is null. */
  cogs: number | null;
  fulfillmentCost: number | null;
  adSpend: number | null;
  netAfterMarketplaceFees: number;
  /** Full net profit is null if any required cost (cogs or fulfillmentCost) is null. */
  netProfit: number | null;
  netMarginPct: number | null;
  /** Contribution before unconfirmed costs (always computed from confirmed inputs). */
  contributionBeforeUnconfirmed: number;
  unconfirmedFields: string[];
  observations: Readonly<FeeObservation>[];
}

function roundCents(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeTieredReferralFee(category: FeeCategory, feeBase: number): number {
  if (feeBase <= 0) return 0;
  let raw = 0;

  if (category.tierMode === "flat" || !category.tiers || category.tiers.length === 0) {
    raw = feeBase * (category.referralPct / 100);
  } else if (category.tierMode === "whole") {
    const matched = category.tiers.find((t) => t.upTo === null || feeBase <= t.upTo) ?? category.tiers[category.tiers.length - 1];
    raw = feeBase * (matched.pct / 100);
  } else {
    let prevCap = 0;
    for (const tier of category.tiers) {
      if (feeBase <= prevCap) break;
      const upper = tier.upTo === null ? feeBase : Math.min(feeBase, tier.upTo);
      const slice = Math.max(0, upper - prevCap);
      raw += slice * (tier.pct / 100);
      if (tier.upTo === null) break;
      prevCap = tier.upTo;
    }
  }

  if (category.minFee !== null && raw < category.minFee) {
    raw = category.minFee;
  }
  return roundCents(raw);
}

export function getFees(
  dataset: FeeDataset,
  opts: { marketplace?: string; category?: string } = {}
): {
  datasetVersion: string;
  marketplaces: MarketplaceSchedule[];
} {
  const marketplaces: MarketplaceSchedule[] = [];

  for (const m of dataset.marketplaces) {
    if (opts.marketplace && m.slug !== opts.marketplace) continue;
    const categories = opts.category
      ? m.categories.filter((c) => c.slug === opts.category || c.comparableKey === opts.category)
      : m.categories;
    marketplaces.push({ ...m, categories });
  }

  return {
    datasetVersion: dataset.datasetVersion,
    marketplaces,
  };
}

export function calculateMargin(dataset: FeeDataset, input: MarginInput): FeeBreakdown {
  if (!Number.isFinite(input.salePrice) || input.salePrice <= 0) {
    throw new Error("salePrice must be a positive finite number");
  }
  const buyerShipping = input.buyerShipping ?? 0;
  if (!Number.isFinite(buyerShipping) || buyerShipping < 0) {
    throw new Error("buyerShipping must be a non-negative finite number");
  }

  const marketplace = dataset.marketplaces.find((m) => m.slug === input.marketplace);
  if (!marketplace) {
    throw new Error(`Unknown marketplace: ${input.marketplace}`);
  }

  const category =
    (input.category
      ? marketplace.categories.find((c) => c.slug === input.category || c.comparableKey === input.category)
      : undefined) ?? marketplace.categories[0];

  if (!category) {
    throw new Error(`No category found for marketplace ${marketplace.slug}`);
  }

  const grossRevenue = roundCents(input.salePrice + buyerShipping);
  const feeBase = marketplace.feeBaseIncludesShipping ? grossRevenue : roundCents(input.salePrice);

  let referralFee = computeTieredReferralFee(category, feeBase);

  // Per-order fee (eBay smallOrderFee threshold <= $10 -> $0.30, > $10 -> $0.40)
  let perOrderFee = 0;
  if (marketplace.smallOrderFee && feeBase <= marketplace.smallOrderFee.upTo) {
    perOrderFee = marketplace.smallOrderFee.amount;
  } else if (marketplace.perOrderFee !== null) {
    perOrderFee = marketplace.perOrderFee;
  }
  perOrderFee = roundCents(perOrderFee);

  const listingFee = roundCents(marketplace.listingFee ?? 0);

  // Payment processing fee (Shopify plan-aware or Etsy fixed rate)
  let paymentProcessingFee = 0;
  if (marketplace.slug === "shopify" && marketplace.plans) {
    const planKey = input.shopifyPlan ?? "basic";
    const plan = marketplace.plans[planKey];
    const cardFee = feeBase * (plan.cardPct / 100) + plan.cardFlat;
    const thirdPartyFee = input.shopifyThirdPartyGateway ? feeBase * (plan.thirdPartyPct / 100) : 0;
    paymentProcessingFee = roundCents(cardFee);
    referralFee = roundCents(referralFee + thirdPartyFee);
  } else if (marketplace.paymentProcessingPct !== null || marketplace.paymentProcessingFlat !== null) {
    paymentProcessingFee = roundCents(
      feeBase * ((marketplace.paymentProcessingPct ?? 0) / 100) + (marketplace.paymentProcessingFlat ?? 0)
    );
  }

  // Etsy Offsite Ads (15% <$10k, 12% >=$10k, capped at $100)
  let offsiteAdsFee = 0;
  if (marketplace.slug === "etsy" && marketplace.offsiteAds && input.etsyOffsiteAds && input.etsyOffsiteAds !== "none") {
    const pct = input.etsyOffsiteAds === "over10k" ? marketplace.offsiteAds.over10kPct : marketplace.offsiteAds.under10kPct;
    offsiteAdsFee = roundCents(Math.min(marketplace.offsiteAds.capUsd, feeBase * (pct / 100)));
  }

  const totalMarketplaceFees = roundCents(
    referralFee + perOrderFee + listingFee + paymentProcessingFee + offsiteAdsFee
  );
  const effectiveFeeRatePct = roundCents((totalMarketplaceFees / grossRevenue) * 100);
  const netAfterMarketplaceFees = roundCents(grossRevenue - totalMarketplaceFees);

  // Strict null preservation: NEVER coerce null costs to 0
  const cogs = input.cogs === undefined ? null : input.cogs;
  const fulfillmentCost = input.fulfillmentCost === undefined ? null : input.fulfillmentCost;
  const adSpend = input.adSpend === undefined ? null : input.adSpend;

  const unconfirmedFields: string[] = [];
  if (cogs === null) unconfirmedFields.push("cogs");
  if (fulfillmentCost === null) unconfirmedFields.push("fulfillmentCost");
  if (adSpend === null) unconfirmedFields.push("adSpend");

  const knownCosts = (cogs ?? 0) + (fulfillmentCost ?? 0) + (adSpend ?? 0);
  const contributionBeforeUnconfirmed = roundCents(netAfterMarketplaceFees - knownCosts);

  // Net profit is only non-null when core costs (cogs + fulfillmentCost) are confirmed (non-null)
  const coreCostsConfirmed = cogs !== null && fulfillmentCost !== null;
  const netProfit = coreCostsConfirmed ? roundCents(netAfterMarketplaceFees - cogs - fulfillmentCost - (adSpend ?? 0)) : null;
  const netMarginPct = netProfit !== null ? roundCents((netProfit / grossRevenue) * 100) : null;

  const observedAt = new Date(dataset.generatedAt).toISOString();
  const entityId = `sku:${marketplace.slug}:${category.slug}`;
  const observations: Readonly<FeeObservation>[] = [
    validateObservation({
      schemaVersion: FEE_SCHEMA_VERSION,
      platform: marketplace.name,
      entityId,
      metric: "marketplace_fee_total",
      value: totalMarketplaceFees,
      unit: "USD/order",
      observedAt,
      basis: marketplace.basis,
      sourceId: `openfeeledger:${marketplace.slug}`,
      sourceState: "success",
      rightsStatus: marketplace.rightsStatus,
      sourceUrl: marketplace.sourceUrl,
    }),
    validateObservation({
      schemaVersion: FEE_SCHEMA_VERSION,
      platform: marketplace.name,
      entityId,
      metric: "fulfillment_cost",
      value: fulfillmentCost,
      unit: "USD/order",
      observedAt,
      basis: fulfillmentCost === null ? marketplace.basis : "user_supplied",
      sourceId: `openfeeledger:${marketplace.slug}`,
      sourceState: fulfillmentCost === null ? "unavailable" : "success",
      rightsStatus: fulfillmentCost === null ? marketplace.rightsStatus : "confirmed",
    }),
    validateObservation({
      schemaVersion: FEE_SCHEMA_VERSION,
      platform: marketplace.name,
      entityId,
      metric: "net_profit",
      value: netProfit,
      unit: "USD/order",
      observedAt,
      basis: marketplace.basis,
      sourceId: `openfeeledger:${marketplace.slug}`,
      sourceState: netProfit === null ? "unavailable" : "success",
      rightsStatus: marketplace.rightsStatus,
    }),
  ];

  return {
    marketplace: marketplace.slug,
    marketplaceName: marketplace.name,
    categorySlug: category.slug,
    categoryLabel: category.label,
    rightsStatus: marketplace.rightsStatus,
    sourceUrl: marketplace.sourceUrl,
    verifiedAt: marketplace.verifiedAt,
    grossRevenue,
    feeBase,
    referralFee,
    perOrderFee,
    listingFee,
    paymentProcessingFee,
    offsiteAdsFee,
    totalMarketplaceFees,
    effectiveFeeRatePct,
    cogs,
    fulfillmentCost,
    adSpend,
    netAfterMarketplaceFees,
    netProfit,
    netMarginPct,
    contributionBeforeUnconfirmed,
    unconfirmedFields,
    observations,
  };
}

export function compareMarketplaces(
  dataset: FeeDataset,
  input: Omit<MarginInput, "marketplace">
): FeeBreakdown[] {
  return dataset.marketplaces
    .map((m) => calculateMargin(dataset, { ...input, marketplace: m.slug }))
    .sort((a, b) => a.totalMarketplaceFees - b.totalMarketplaceFees);
}
