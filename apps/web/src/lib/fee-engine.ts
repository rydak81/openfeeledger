import rawDataset from "./fees-us-2026.json";

export type RightsStatus = "confirmed" | "restricted" | "unknown";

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
  basis: "synthetic" | "official_published" | "user_supplied";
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

export interface BreakdownResult {
  marketplace: string;
  marketplaceName: string;
  shortName: string;
  categoryLabel: string;
  sourceUrl: string;
  verifiedAt: string;
  accountFeeMonthly: number | null;
  grossRevenue: number;
  referralFee: number;
  perOrderFee: number;
  listingFee: number;
  paymentProcessingFee: number;
  offsiteAdsFee: number;
  totalMarketplaceFees: number;
  effectiveFeeRatePct: number;
  cogs: number | null;
  fulfillmentCost: number | null;
  adSpend: number | null;
  netAfterMarketplaceFees: number;
  netProfit: number | null;
  netMarginPct: number | null;
  unconfirmedFields: string[];
}

export const DATASET = rawDataset as unknown as FeeDataset;

function roundCents(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function computeReferral(category: FeeCategory, feeBase: number): number {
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
      raw += Math.max(0, upper - prevCap) * (tier.pct / 100);
      if (tier.upTo === null) break;
      prevCap = tier.upTo;
    }
  }
  if (category.minFee !== null && raw < category.minFee) raw = category.minFee;
  return roundCents(raw);
}

export function compareAllMarketplaces(params: {
  comparableKey: string;
  salePrice: number;
  buyerShipping: number;
  cogs: number | null;
  fulfillmentCost: number | null;
  adSpend: number | null;
  etsyOffsiteAds: "none" | "under10k" | "over10k";
  shopifyPlan: "basic" | "grow" | "advanced";
  shopifyThirdPartyGateway: boolean;
}): BreakdownResult[] {
  const grossRevenue = roundCents(Math.max(0.01, params.salePrice) + Math.max(0, params.buyerShipping));

  const results = DATASET.marketplaces.map((m) => {
    const category =
      m.categories.find((c) => c.comparableKey === params.comparableKey) ?? m.categories[0];

    const feeBase = m.feeBaseIncludesShipping ? grossRevenue : roundCents(Math.max(0.01, params.salePrice));
    let referralFee = computeReferral(category, feeBase);

    let perOrderFee = 0;
    if (m.smallOrderFee && feeBase <= m.smallOrderFee.upTo) {
      perOrderFee = m.smallOrderFee.amount;
    } else if (m.perOrderFee !== null) {
      perOrderFee = m.perOrderFee;
    }
    perOrderFee = roundCents(perOrderFee);

    const listingFee = roundCents(m.listingFee ?? 0);

    let paymentProcessingFee = 0;
    if (m.slug === "shopify" && m.plans) {
      const plan = m.plans[params.shopifyPlan];
      paymentProcessingFee = roundCents(feeBase * (plan.cardPct / 100) + plan.cardFlat);
      if (params.shopifyThirdPartyGateway) {
        referralFee = roundCents(referralFee + feeBase * (plan.thirdPartyPct / 100));
      }
    } else if (m.paymentProcessingPct !== null || m.paymentProcessingFlat !== null) {
      paymentProcessingFee = roundCents(
        feeBase * ((m.paymentProcessingPct ?? 0) / 100) + (m.paymentProcessingFlat ?? 0)
      );
    }

    let offsiteAdsFee = 0;
    if (m.slug === "etsy" && m.offsiteAds && params.etsyOffsiteAds !== "none") {
      const pct = params.etsyOffsiteAds === "over10k" ? m.offsiteAds.over10kPct : m.offsiteAds.under10kPct;
      offsiteAdsFee = roundCents(Math.min(m.offsiteAds.capUsd, feeBase * (pct / 100)));
    }

    const totalMarketplaceFees = roundCents(
      referralFee + perOrderFee + listingFee + paymentProcessingFee + offsiteAdsFee
    );
    const effectiveFeeRatePct = roundCents((totalMarketplaceFees / grossRevenue) * 100);
    const netAfterMarketplaceFees = roundCents(grossRevenue - totalMarketplaceFees);

    const unconfirmedFields: string[] = [];
    if (params.cogs === null) unconfirmedFields.push("cogs");
    if (params.fulfillmentCost === null) unconfirmedFields.push("fulfillmentCost");
    if (params.adSpend === null) unconfirmedFields.push("adSpend");

    const coreConfirmed = params.cogs !== null && params.fulfillmentCost !== null;
    const netProfit = coreConfirmed
      ? roundCents(netAfterMarketplaceFees - (params.cogs as number) - (params.fulfillmentCost as number) - (params.adSpend ?? 0))
      : null;
    const netMarginPct = netProfit !== null ? roundCents((netProfit / grossRevenue) * 100) : null;

    return {
      marketplace: m.slug,
      marketplaceName: m.name,
      shortName: m.shortName,
      categoryLabel: category.label,
      sourceUrl: m.sourceUrl,
      verifiedAt: m.verifiedAt,
      accountFeeMonthly: m.accountFeeMonthly,
      grossRevenue,
      referralFee,
      perOrderFee,
      listingFee,
      paymentProcessingFee,
      offsiteAdsFee,
      totalMarketplaceFees,
      effectiveFeeRatePct,
      cogs: params.cogs,
      fulfillmentCost: params.fulfillmentCost,
      adSpend: params.adSpend,
      netAfterMarketplaceFees,
      netProfit,
      netMarginPct,
      unconfirmedFields,
    };
  });

  results.sort((a, b) => a.totalMarketplaceFees - b.totalMarketplaceFees);
  return results;
}
