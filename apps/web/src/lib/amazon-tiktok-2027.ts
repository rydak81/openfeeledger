import { DATASET, calculateMargin, type FeeBreakdown } from "@/lib/fee-engine";

export const COMPARE_PRICE = 25;
export const COMPARE_PATH = "/compare/amazon-vs-tiktok-shop-25-2027";
export const COMPARE_CATEGORY = "kitchen";
export const CALCULATOR_HREF = "/?price=25&category=kitchen&shipping=0&ads=0";

function marketplace(slug: "amazon" | "tiktok-shop") {
  const found = DATASET.marketplaces.find((m) => m.slug === slug);
  if (!found) throw new Error("Missing marketplace " + slug);
  return found;
}

export const AMAZON = marketplace("amazon");
export const TIKTOK = marketplace("tiktok-shop");

export function categoryFor(slug: "amazon" | "tiktok-shop") {
  const schedule = marketplace(slug);
  const match = schedule.categories.find((c) => c.comparableKey === COMPARE_CATEGORY);
  if (!match) throw new Error("Missing " + slug + " kitchen category");
  return match;
}

export function quote(slug: "amazon" | "tiktok-shop"): FeeBreakdown {
  const match = categoryFor(slug);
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

export function publishedOrNa(value: number | null) {
  return value == null ? "n/a" : value;
}
