import { DATASET, calculateMargin, type FeeBreakdown } from "@/lib/fee-engine";

export const COMPARE_PRICE = 40;
export const COMPARE_PATH = "/compare/ebay-vs-etsy-40";
export const SHARED_KEYS = ["general", "apparel", "jewelry", "watches"] as const;

function marketplace(slug: "ebay" | "etsy") {
  const found = DATASET.marketplaces.find((m) => m.slug === slug);
  if (!found) throw new Error("Missing marketplace " + slug);
  return found;
}

export const EBAY = marketplace("ebay");
export const ETSY = marketplace("etsy");

export function quote(slug: "ebay" | "etsy", category: string): FeeBreakdown {
  const schedule = marketplace(slug);
  const match = schedule.categories.find((c) => c.slug === category || c.comparableKey === category);
  if (!match) throw new Error("Missing " + slug + " category " + category);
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

export function categoryLabel(slug: "ebay" | "etsy", category: string) {
  const match = marketplace(slug).categories.find((c) => c.comparableKey === category);
  return match?.label ?? category;
}
