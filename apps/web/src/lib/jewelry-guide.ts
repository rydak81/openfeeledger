import { DATASET, calculateMargin, type FeeBreakdown } from "@/lib/fee-engine";

export const GUIDE_PATH = "/guides/jewelry-seller-fees-2026";
export const GUIDE_PRICES = [50, 250, 400] as const;
export const JEWELRY_CHANNELS = ["amazon", "walmart", "ebay", "tiktok-shop", "etsy"] as const;

export type JewelryChannel = (typeof JEWELRY_CHANNELS)[number];

function schedule(slug: JewelryChannel) {
  const found = DATASET.marketplaces.find((m) => m.slug === slug);
  if (!found) throw new Error("Missing marketplace " + slug);
  const category = found.categories.find((c) => c.comparableKey === "jewelry");
  if (!category) throw new Error("Missing jewelry category for " + slug);
  return { marketplace: found, category };
}

export function jewelryRows() {
  return JEWELRY_CHANNELS.map((slug) => ({ slug, ...schedule(slug) }));
}

export function jewelryQuote(slug: JewelryChannel, salePrice: number): FeeBreakdown {
  const { category } = schedule(slug);
  return calculateMargin(DATASET, {
    marketplace: slug,
    category: category.slug,
    salePrice,
    buyerShipping: 0,
    cogs: null,
    fulfillmentCost: null,
    adSpend: null,
  });
}

export function scheduleLabel(slug: JewelryChannel) {
  const { category } = schedule(slug);
  if (category.note) return category.note;
  if (category.tiers) {
    return category.tiers
      .map((tier) =>
        tier.upTo === null ? tier.pct + "% above the last threshold" : tier.pct + "% up to $" + tier.upTo,
      )
      .join("; ");
  }
  return category.referralPct + "%";
}

export function perOrderPublished(slug: JewelryChannel) {
  const { marketplace } = schedule(slug);
  return marketplace.perOrderFee != null || marketplace.smallOrderFee != null;
}

export function listingPublished(slug: JewelryChannel) {
  return schedule(slug).marketplace.listingFee != null;
}

export function processingDisplay(slug: JewelryChannel, quote: FeeBreakdown) {
  const { marketplace } = schedule(slug);
  if (marketplace.paymentProcessingPct != null || marketplace.paymentProcessingFlat != null) {
    return quote.paymentProcessingFee ?? "Not published";
  }
  if (/bundled|included/i.test(marketplace.paymentProcessingNote ?? "")) return "Included";
  return "Not published";
}
