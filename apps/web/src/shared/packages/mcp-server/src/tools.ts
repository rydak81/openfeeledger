import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DATASET } from "../../fee-engine/src/dataset.ts";
import {
  calculateMargin,
  compareMarketplaces,
  getFees,
  listSources,
  targetPrice,
} from "../../fee-engine/src/engine.ts";
import { comparisonQuery, feesQuery, marginQuery, targetQuery } from "../../fee-engine/src/inputs.ts";
import { impactQuery, analyzeRows } from "../../fee-engine/src/impact.ts";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const amount = z.number().nullable();
const quote = z.looseObject({
  marketplace: z.string(),
  categorySlug: z.string(),
  approximateCategory: z.boolean(),
  currency: z.literal("USD"),
  basis: z.literal("estimated"),
  totalMarketplaceFees: amount,
  netProfit: amount,
  netMarginPct: amount,
  contributionBeforeUnconfirmed: z.number(),
  unconfirmedFields: z.array(z.string()),
  warnings: z.array(z.string()),
  sourceUrl: z.string(),
  verifiedAt: z.string(),
  datasetVersion: z.string(),
});
const analysis = z.looseObject({
  summary: z.object({
    complete: z.number(),
    excluded: z.number(),
    below: z.number(),
    newlyBelow: z.number(),
    monthlyLoss: amount,
    monthlyGain: amount,
    monthlyChange: amount,
    annualChange: amount,
  }),
  results: z.array(
    z.looseObject({
      sku: z.string(),
      oldMarginPct: z.number(),
      newMarginPct: z.number(),
      monthlyChange: z.number(),
      annualChange: z.number(),
      targetPrice: z.number(),
      status: z.string(),
    }),
  ),
  problems: z.array(z.object({ row: z.number(), sku: z.string(), reason: z.string() })),
});
function result<T extends Record<string, unknown>>(data: T) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data) }], structuredContent: data };
}
export function createServer() {
  const server = new McpServer({ name: "openfeeledger-mcp", version: "2.0.0" });
  server.registerTool(
    "get_fees",
    {
      title: "US fee schedules",
      annotations,
      description:
        "List public US category slugs, comparable keys, rules and dated source URLs. Filter by marketplace or category. No account data.",
      inputSchema: feesQuery,
      outputSchema: z.object({
        datasetVersion: z.string(),
        currency: z.literal("USD"),
        marketplaces: z.array(
          z.looseObject({
            slug: z.string(),
            sourceUrl: z.string(),
            verifiedAt: z.string(),
            categories: z.array(z.looseObject({ slug: z.string(), comparableKey: z.string() })),
          }),
        ),
      }),
    },
    (args) => result(getFees(DATASET, args)),
  );
  server.registerTool(
    "list_sources",
    {
      title: "Verified fee sources",
      annotations,
      description:
        "List each marketplace's official source URL and verified date. Optional marketplace filter. Fulfillment defaults stay null when unpublished. No account data.",
      inputSchema: z.strictObject({ marketplace: feesQuery.shape.marketplace }),
      outputSchema: z.object({
        datasetVersion: z.string(),
        currency: z.literal("USD"),
        marketplaces: z.array(
          z.object({
            slug: z.string(),
            name: z.string(),
            sourceUrl: z.string(),
            verifiedAt: z.string(),
            fulfillmentFeeDefault: z.number().nullable(),
            fulfillmentFeeState: z.enum(["unavailable", "success"]),
          }),
        ),
      }),
    },
    (args) => result(listSources(DATASET, args)),
  );
  server.registerTool(
    "calculate_margin",
    {
      title: "Estimate order contribution",
      annotations,
      description:
        "Estimate USD fees and contribution for one order. Use get_fees for category keys. Missing COGS, fulfillment or advertising means incomplete profit. Set 0 only when confirmed. Include buyer tax where applicable.",
      inputSchema: marginQuery,
      outputSchema: quote,
    },
    (args) => result(calculateMargin(DATASET, args)),
  );
  server.registerTool(
    "compare_marketplaces",
    {
      title: "Compare selling channels",
      annotations,
      description:
        "Compare six US channels by modeled fees with optional cost overrides. Use a comparableKey from get_fees. Check approximateCategory, warnings and unknowns before suggesting a channel.",
      inputSchema: comparisonQuery,
      outputSchema: z.object({ results: z.array(quote) }),
    },
    (args) => result({ results: compareMarketplaces(DATASET, args) }),
  );
  server.registerTool(
    "calculate_target_price",
    {
      title: "Price for a target margin",
      annotations,
      description:
        "Find a USD item price at or above salePrice to meet targetMarginPct, recalculating fee tiers. Enter 20 for 20%. Dollar costs stay fixed.",
      inputSchema: targetQuery,
      outputSchema: z.looseObject({ price: amount, reason: z.string(), targetMarginPct: z.number() }),
    },
    (args) => result(targetPrice(DATASET, args)),
  );
  server.registerTool(
    "analyze_fee_changes",
    {
      title: "Analyze Amazon 2027 margin impact",
      annotations,
      description:
        "Model per-SKU contribution, target price and annualized impact from seller-supplied old and new Amazon US fulfillment charges. One order per unit, flat rates, constant sales. Excludes duplicates. No account access or rate lookup.",
      inputSchema: impactQuery,
      outputSchema: analysis,
    },
    ({ rows }) => result(analyzeRows(rows.map((values, i) => ({ row: i + 1, values })))),
  );
  return server;
}
