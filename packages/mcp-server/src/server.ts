#!/usr/bin/env node
/**
 * OpenFeeLedger MCP server (stdio JSON-RPC 2.0, MCP protocol 2024-11-05)
 * Exposes:
 *  - get_fees
 *  - calculate_margin
 *  - compare_marketplaces
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import {
  getFees,
  calculateMargin,
  compareMarketplaces,
  type FeeDataset,
  type MarginInput,
} from "../../fee-engine/src/index.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataset: FeeDataset = JSON.parse(
  readFileSync(resolve(__dirname, "../../../data/fees-us-2026.json"), "utf8")
);

const TOOLS = [
  {
    name: "get_fees",
    description:
      "Retrieve verified US marketplace fee schedules (Amazon, eBay, Etsy, Shopify, Walmart, TikTok Shop) with official source URLs and verification dates.",
    inputSchema: {
      type: "object",
      properties: {
        marketplace: {
          type: "string",
          enum: ["amazon", "walmart", "tiktok-shop", "ebay", "etsy", "shopify"],
          description: "Optional marketplace slug filter.",
        },
        category: { type: "string", description: "Optional category slug or comparableKey." },
      },
    },
  },
  {
    name: "calculate_margin",
    description:
      "Calculate itemized marketplace fees, net profit, margin %, and observations for one marketplace. Preserves null for unconfirmed costs (never converts null to 0).",
    inputSchema: {
      type: "object",
      required: ["marketplace", "salePrice"],
      properties: {
        marketplace: { type: "string", enum: ["amazon", "walmart", "tiktok-shop", "ebay", "etsy", "shopify"] },
        category: { type: "string" },
        salePrice: { type: "number" },
        buyerShipping: { type: "number" },
        cogs: { type: ["number", "null"] },
        fulfillmentCost: { type: ["number", "null"] },
        adSpend: { type: ["number", "null"] },
        etsyOffsiteAds: { type: "string", enum: ["none", "under10k", "over10k"] },
        shopifyPlan: { type: "string", enum: ["basic", "grow", "advanced"] },
        shopifyThirdPartyGateway: { type: "boolean" },
      },
    },
  },
  {
    name: "compare_marketplaces",
    description:
      "Compare fees and margins side-by-side across all 6 US marketplaces for a given sale price, category, and cost inputs, sorted by lowest total marketplace fees.",
    inputSchema: {
      type: "object",
      required: ["salePrice"],
      properties: {
        category: { type: "string", default: "general" },
        salePrice: { type: "number" },
        buyerShipping: { type: "number" },
        cogs: { type: ["number", "null"] },
        fulfillmentCost: { type: ["number", "null"] },
        adSpend: { type: ["number", "null"] },
        etsyOffsiteAds: { type: "string", enum: ["none", "under10k", "over10k"] },
        shopifyPlan: { type: "string", enum: ["basic", "grow", "advanced"] },
        shopifyThirdPartyGateway: { type: "boolean" },
      },
    },
  },
];

interface JsonRpcReq {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function send(msg: Record<string, unknown>) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function handleRequest(req: JsonRpcReq) {
  const { id, method, params } = req;
  try {
    if (method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "openfeeledger-mcp", version: "1.0.0" },
        },
      });
    }
    if (method === "notifications/initialized") {
      return;
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const name = String(params?.name ?? "");
      const args = (params?.arguments ?? {}) as Record<string, unknown>;
      let payload: unknown;
      if (name === "get_fees") {
        payload = getFees(dataset, args as Parameters<typeof getFees>[1]);
      } else if (name === "calculate_margin") {
        payload = calculateMargin(dataset, args as unknown as MarginInput);
      } else if (name === "compare_marketplaces") {
        payload = compareMarketplaces(dataset, args as unknown as Omit<MarginInput, "marketplace">);
      } else {
        throw new Error(`Unknown tool: ${name}`);
      }
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        },
      });
    }
    if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
      });
    }
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed) as JsonRpcReq);
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: String(err) } });
  }
});
