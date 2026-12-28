import { z } from "zod";
import { money } from "./money.ts";
export const channels = ["amazon", "walmart", "tiktok-shop", "ebay", "etsy", "shopify"] as const;
export const marketplace = z.enum(channels);
const category = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .describe("Category slug or comparable key from get_fees. Omit for general.");
export const feesQuery = z.strictObject({
  marketplace: marketplace.optional(),
  category: category.optional(),
});
export const costs = z.strictObject({
  cogs: money.nullable().optional(),
  fulfillmentCost: money.nullable().optional(),
  adSpend: money.nullable().optional(),
});
const common = {
  ...costs.shape,
  category: category.optional(),
  salePrice: money.positive(),
  buyerShipping: money.optional(),
  salesTax: money.optional().describe("Buyer tax in USD, excluded from seller revenue"),
  currency: z.literal("USD").optional(),
  etsyOffsiteAds: z.enum(["none", "under10k", "over10k"]).optional(),
  shopifyPlan: z.enum(["basic", "grow", "advanced"]).optional(),
  shopifyThirdPartyGateway: z.boolean().optional(),
  gatewayFee: money
    .nullable()
    .optional()
    .describe("External processor charge in USD for this order, excluding Shopify surcharge"),
  shopifyMonthlyOrders: z
    .number()
    .int()
    .positive()
    .max(10_000_000)
    .optional()
    .describe("Include the selected monthly plan apportioned across this many orders"),
  tiktokPromotion: z
    .enum([
      "new-trading-cards",
      "coins",
      "new-electronics",
      "toys",
      "pre-owned-cards",
      "jewelry",
      "new-watches",
      "pre-owned-watches",
    ])
    .optional()
    .describe("Only for seller-confirmed eligible product groups"),
  saleDate: z.iso
    .date()
    .optional()
    .describe("TikTok fee assessment date in GMT-8 for the high-value promotion only"),
};
export const marginQuery = z.strictObject({ ...common, marketplace });
export const comparisonQuery = z.strictObject({
  ...common,
  overrides: z.partialRecord(marketplace, costs).optional(),
});
export type MarginInput = z.infer<typeof marginQuery>;
export type ComparisonInput = z.infer<typeof comparisonQuery>;
export const targetQuery = marginQuery.extend({ targetMarginPct: money.max(99.99) });
