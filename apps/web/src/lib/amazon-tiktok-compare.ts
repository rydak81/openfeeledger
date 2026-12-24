import { DATASET, calculateMargin, type FeeBreakdown } from "@/lib/fee-engine";

export const COMPARE_PRICE = 25;
export const COMPARE_PATH = "/compare/amazon-vs-tiktok-shop-25";

export type Quote = FeeBreakdown | null;

function marketplace(slug: "amazon" | "tiktok-shop") {
  const found = DATASET.marketplaces.find((m) => m.slug === slug);
  if (!found) throw new Error("Missing marketplace " + slug);
  return found;
}

export const AMAZON = marketplace("amazon");
export const TIKTOK = marketplace("tiktok-shop");

export function quote(slug: "amazon" | "tiktok-shop", category: string): Quote {
  const schedule = marketplace(slug);
  const match = schedule.categories.find((c) => c.slug === category || c.comparableKey === category);
  if (!match) return null;
  return calculateMargin(DATASET, {
    marketplace: slug,
    category: match.slug,
    salePrice: COMPARE_PRICE,
    buyerShipping: 0,
    cogs: null,
    fulfillmentCost: null,
    adSpend: null,
  });
}

export function sharedCategoryKeys() {
  const amazonKeys = new Set(AMAZON.categories.map((c) => c.comparableKey));
  return TIKTOK.categories.map((c) => c.comparableKey).filter((key) => amazonKeys.has(key));
}

export function moneyOrUnknown(value: number | null | undefined) {
  return value == null ? null : value;
}
