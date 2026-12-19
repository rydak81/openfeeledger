"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Database,
  Github,
  Layers,
  Menu,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  TrendingUp,
  X,
} from "lucide-react";
import { DATASET, compareAllMarketplaces } from "@/lib/fee-engine";

const GITHUB_URL = "https://github.com/rydak81/openfeeledger";
const MARKETPLACE_BETA_URL = "https://marketplacebeta.com";

const CATEGORIES = [
  { key: "general", label: "General / Home & Supplies" },
  { key: "apparel", label: "Clothing & Apparel" },
  { key: "beauty", label: "Beauty & Personal Care" },
  { key: "electronics", label: "Consumer Electronics" },
  { key: "collectibles", label: "Collectibles & Trading Cards" },
  { key: "furniture", label: "Furniture" },
];

const PRESETS = [
  {
    name: "Mid-Market Home SKU",
    badge: "Default",
    salePrice: 39.99,
    buyerShipping: 0,
    cogs: 8.5,
    fulfillmentCost: 5.25,
    category: "general",
  },
  {
    name: "Low-price desk organizer",
    badge: "Demo",
    salePrice: 14.0,
    buyerShipping: 0,
    cogs: 4.25,
    fulfillmentCost: 3.9,
    category: "general",
  },
  {
    name: "Premium Apparel ($85)",
    badge: "Tiered",
    salePrice: 85.0,
    buyerShipping: 0,
    cogs: 21.0,
    fulfillmentCost: 6.5,
    category: "apparel",
  },
];

const CHANNEL_COLORS: Record<string, { bar: string; dot: string; badge: string }> = {
  shopify: { bar: "bg-emerald-600", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  "tiktok-shop": { bar: "bg-sky-600", dot: "bg-sky-500", badge: "bg-sky-50 text-sky-800 border-sky-200" },
  etsy: { bar: "bg-amber-500", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  ebay: { bar: "bg-indigo-600", dot: "bg-indigo-500", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  walmart: { bar: "bg-blue-600", dot: "bg-blue-500", badge: "bg-blue-50 text-blue-800 border-blue-200" },
  amazon: { bar: "bg-slate-800", dot: "bg-slate-800", badge: "bg-slate-100 text-slate-800 border-slate-300" },
};

function fmtUsd(val: number | null): string {
  if (val === null) return "unknown";
  const sign = val < 0 ? "-" : "";
  return `${sign}$${Math.abs(val).toFixed(2)}`;
}

function fmtMonthly(val: number | null): string {
  if (val === null) return "unknown";
  if (val === 0) return "$0/mo";
  return `$${val.toFixed(2)}/mo`;
}

export default function FeeCalculatorClient() {
  const [salePrice, setSalePrice] = useState<number>(39.99);
  const [buyerShipping, setBuyerShipping] = useState<number>(0);
  const [cogs, setCogs] = useState<number>(8.5);
  const [cogsUnknown, setCogsUnknown] = useState<boolean>(false);
  const [fulfillmentCost, setFulfillmentCost] = useState<number>(5.25);
  const [fulfillmentUnknown, setFulfillmentUnknown] = useState<boolean>(false);
  const [adSpend, setAdSpend] = useState<number>(0);
  const [adSpendUnknown, setAdSpendUnknown] = useState<boolean>(false);
  const [category, setCategory] = useState<string>("general");
  const [etsyOffsiteAds, setEtsyOffsiteAds] = useState<"none" | "under10k" | "over10k">("none");
  const [shopifyPlan, setShopifyPlan] = useState<"basic" | "grow" | "advanced">("basic");
  const [shopifyThirdParty, setShopifyThirdParty] = useState<boolean>(false);
  const [mcpTab, setMcpTab] = useState<"calculate_margin" | "get_fees" | "observations">("calculate_margin");
  const [menuOpen, setMenuOpen] = useState(false);

  const results = useMemo(
    () =>
      compareAllMarketplaces({
        comparableKey: category,
        salePrice,
        buyerShipping,
        cogs: cogsUnknown ? null : cogs,
        fulfillmentCost: fulfillmentUnknown ? null : fulfillmentCost,
        adSpend: adSpendUnknown ? null : adSpend,
        etsyOffsiteAds,
        shopifyPlan,
        shopifyThirdPartyGateway: shopifyThirdParty,
      }),
    [
      category,
      salePrice,
      buyerShipping,
      cogs,
      cogsUnknown,
      fulfillmentCost,
      fulfillmentUnknown,
      adSpend,
      adSpendUnknown,
      etsyOffsiteAds,
      shopifyPlan,
      shopifyThirdParty,
    ]
  );

  const best = results[0];
  const worst = results[results.length - 1];
  const feeSpread = best && worst ? Math.max(0, worst.totalMarketplaceFees - best.totalMarketplaceFees) : 0;

  const mcpPreviewJson = useMemo(() => {
    if (mcpTab === "get_fees") {
      return JSON.stringify(
        {
          tool: "get_fees",
          arguments: { category },
          responseSummary: {
            datasetVersion: DATASET.datasetVersion,
            schemaVersion: DATASET.schemaVersion,
            marketplaces: results.length,
          },
        },
        null,
        2
      );
    }
    if (mcpTab === "observations") {
      const sample = best ?? results[0];
      return JSON.stringify(
        {
          schemaVersion: DATASET.schemaVersion,
          nullPolicy: "never-convert-null-to-zero",
          observations: sample
            ? [
                {
                  platform: sample.marketplaceName,
                  entityId: `sku:${sample.marketplace}:${category}`,
                  metric: "marketplace_fee_total",
                  value: sample.totalMarketplaceFees,
                  unit: "USD/order",
                  sourceState: "success",
                },
                {
                  platform: sample.marketplaceName,
                  entityId: `sku:${sample.marketplace}:${category}`,
                  metric: "fulfillment_cost",
                  value: sample.fulfillmentCost,
                  unit: "USD/order",
                  sourceState: sample.fulfillmentCost === null ? "unavailable" : "success",
                },
                {
                  platform: sample.marketplaceName,
                  entityId: `sku:${sample.marketplace}:${category}`,
                  metric: "net_profit",
                  value: sample.netProfit,
                  unit: "USD/order",
                  sourceState: sample.netProfit === null ? "unavailable" : "success",
                },
              ]
            : [],
        },
        null,
        2
      );
    }
    return JSON.stringify(
      {
        tool: "calculate_margin",
        arguments: {
          marketplace: best?.marketplace ?? "amazon",
          category,
          salePrice,
          buyerShipping,
          cogs: cogsUnknown ? null : cogs,
          fulfillmentCost: fulfillmentUnknown ? null : fulfillmentCost,
          adSpend: adSpendUnknown ? null : adSpend,
        },
        result: best
          ? {
              marketplace: best.marketplace,
              totalMarketplaceFees: best.totalMarketplaceFees,
              effectiveFeeRatePct: best.effectiveFeeRatePct,
              netAfterMarketplaceFees: best.netAfterMarketplaceFees,
              netProfit: best.netProfit,
              netMarginPct: best.netMarginPct,
              unconfirmedFields: best.unconfirmedFields,
              verifiedAt: best.verifiedAt,
              sourceUrl: best.sourceUrl,
            }
          : null,
      },
      null,
      2
    );
  }, [mcpTab, category, results, best, salePrice, buyerShipping, cogs, cogsUnknown, fulfillmentCost, fulfillmentUnknown, adSpend, adSpendUnknown]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
              <Layers className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-slate-900 text-base">OpenFeeLedger</span>
                <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  Open source
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 leading-none mt-0.5">
                US marketplace fees, margins, and MCP tools
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#calculator" className="hover:text-slate-900 transition-colors">Calculator</a>
            <a href="#sources" className="hover:text-slate-900 transition-colors">Verified Sources</a>
            <a href="#mcp" className="hover:text-slate-900 transition-colors">MCP</a>
            <a href={GITHUB_URL} className="hover:text-slate-900 transition-colors" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </nav>

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-3 text-sm font-medium text-slate-700">
            <a href="#calculator" onClick={() => setMenuOpen(false)}>Calculator</a>
            <a href="#sources" onClick={() => setMenuOpen(false)}>Verified Sources</a>
            <a href="#mcp" onClick={() => setMenuOpen(false)}>MCP</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
          </nav>
        )}
      </header>

      <section id="top" className="relative overflow-hidden bg-slate-950 text-white border-b border-slate-800">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-900/30 via-slate-950 to-slate-950 pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Official US fee tables, cited and dated</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
                Know what every marketplace takes —{" "}
                <span className="text-emerald-400">before you list or ask AI.</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Compare official US selling fees, tiered referral schedules, payment processing, and true net margin across{" "}
                <strong className="text-white font-semibold">Amazon, Walmart, TikTok Shop, eBay, Etsy, and Shopify</strong>.
                Deterministic TypeScript math, unknown costs stay unknown, and a native MCP server for AI assistants.
              </p>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2 max-w-xl">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">6</div>
                  <div className="text-xs text-slate-400 mt-0.5">US Marketplaces</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">100%</div>
                  <div className="text-xs text-slate-400 mt-0.5">Official Source URLs</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                  <div className="font-mono text-2xl font-bold text-sky-400 tabular-nums">MCP</div>
                  <div className="text-xs text-slate-400 mt-0.5">Null-safe tools</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-900">
                <img
                  src="/images/hero-commerce.jpg"
                  alt="E-commerce seller desk with shipping cartons, a laptop, and a thermal label printer"
                  className="w-full h-56 sm:h-72 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">Dataset {DATASET.datasetVersion}</div>
                    <div className="text-slate-300">Unconfirmed costs stay unknown</div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
                    MCP stdio ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main id="calculator" className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 space-y-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
                <h2 className="font-bold text-slate-900 text-base">Unit Economics Inputs</h2>
              </div>
              <span className="font-mono text-[11px] text-slate-500">USD / order</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Quick Scenarios</label>
              <div className="grid grid-cols-1 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setSalePrice(p.salePrice);
                      setBuyerShipping(p.buyerShipping);
                      setCogs(p.cogs);
                      setCogsUnknown(false);
                      setFulfillmentCost(p.fulfillmentCost);
                      setFulfillmentUnknown(false);
                      setAdSpend(0);
                      setAdSpendUnknown(false);
                      setCategory(p.category);
                    }}
                    className="flex items-center justify-between rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 px-3 py-2 text-left transition-colors"
                  >
                    <span className="text-xs font-semibold text-slate-800">{p.name}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      ${p.salePrice.toFixed(2)} · {p.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="category" className="text-xs font-semibold text-slate-700">
                Product Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="salePrice" className="text-xs font-semibold text-slate-700">
                  Item Price ($)
                </label>
                <input
                  id="salePrice"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={salePrice}
                  onChange={(e) => setSalePrice(Math.max(0.01, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="buyerShipping" className="text-xs font-semibold text-slate-700">
                  Buyer Shipping ($)
                </label>
                <input
                  id="buyerShipping"
                  type="number"
                  min={0}
                  step={0.5}
                  value={buyerShipping}
                  onChange={(e) => setBuyerShipping(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="cogs" className="text-xs font-semibold text-slate-700">
                  Product COGS ($)
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cogsUnknown}
                    onChange={(e) => setCogsUnknown(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Mark unknown
                </label>
              </div>
              <input
                id="cogs"
                type="number"
                min={0}
                step={0.25}
                disabled={cogsUnknown}
                value={cogs}
                onChange={(e) => setCogs(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="fulfillment" className="text-xs font-semibold text-slate-700">
                  Fulfillment / Shipping ($)
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fulfillmentUnknown}
                    onChange={(e) => setFulfillmentUnknown(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Mark unknown
                </label>
              </div>
              <input
                id="fulfillment"
                type="number"
                min={0}
                step={0.25}
                disabled={fulfillmentUnknown}
                value={fulfillmentCost}
                onChange={(e) => setFulfillmentCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="adSpend" className="text-xs font-semibold text-slate-700">
                  Ad Spend / Unit ($)
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adSpendUnknown}
                    onChange={(e) => setAdSpendUnknown(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Mark unknown
                </label>
              </div>
              <input
                id="adSpend"
                type="number"
                min={0}
                step={0.25}
                disabled={adSpendUnknown}
                value={adSpend}
                onChange={(e) => setAdSpend(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Channel Modifiers</div>
              <div className="space-y-1.5">
                <label htmlFor="etsyAds" className="text-xs font-semibold text-slate-700">
                  Etsy Offsite Ads Attribution
                </label>
                <select
                  id="etsyAds"
                  value={etsyOffsiteAds}
                  onChange={(e) => setEtsyOffsiteAds(e.target.value as "none" | "under10k" | "over10k")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                >
                  <option value="none">None (Organic / Direct Order)</option>
                  <option value="over10k">12% Offsite Ad (Shop ≥ $10k/yr, $100 cap)</option>
                  <option value="under10k">15% Offsite Ad (Shop &lt; $10k/yr, $100 cap)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="shopifyPlan" className="text-xs font-semibold text-slate-700">
                  Shopify Plan (US Online Card Rate)
                </label>
                <select
                  id="shopifyPlan"
                  value={shopifyPlan}
                  onChange={(e) => setShopifyPlan(e.target.value as "basic" | "grow" | "advanced")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                >
                  <option value="basic">Basic ($39/mo · 2.9% + $0.30)</option>
                  <option value="grow">Grow ($105/mo · 2.7% + $0.30)</option>
                  <option value="advanced">Advanced ($399/mo · 2.5% + $0.30)</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shopifyThirdParty}
                    onChange={(e) => setShopifyThirdParty(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  Using 3rd-party gateway (adds 2% / 1% / 0.6%)
                </label>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8 space-y-6">
            {best && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                    <span>Lowest Total Fees</span>
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900">{best.shortName}</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                    ${best.totalMarketplaceFees.toFixed(2)} ({best.effectiveFeeRatePct.toFixed(2)}%)
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Top Net Profit / Order</div>
                  <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                    {best.netProfit !== null ? fmtUsd(best.netProfit) : "unknown"}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {best.netMarginPct !== null
                      ? `${best.netMarginPct.toFixed(1)}% net margin on ${best.shortName}`
                      : "Unknown costs stay unknown until you enter them"}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">Channel Fee Spread</div>
                  <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                    +${feeSpread.toFixed(2)}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Difference per order ({best.shortName} vs. {worst?.shortName})
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Take-Rate &amp; Unit Economics Breakdown</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ranked lowest to highest marketplace fee on a{" "}
                    <span className="font-mono font-semibold text-slate-700">${(salePrice + buyerShipping).toFixed(2)}</span>{" "}
                    gross order
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Fees
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" /> COGS + Fulfillment
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Net Profit
                  </span>
                </div>
              </div>

              <div className="space-y-3.5">
                {results.map((r, idx) => {
                  const feePct = Math.min(100, (r.totalMarketplaceFees / r.grossRevenue) * 100);
                  const knownCost = (r.cogs ?? 0) + (r.fulfillmentCost ?? 0) + (r.adSpend ?? 0);
                  const costPct = Math.min(100 - feePct, (knownCost / r.grossRevenue) * 100);
                  const profitPct = r.netProfit !== null && r.netProfit > 0 ? Math.max(0, 100 - feePct - costPct) : 0;

                  return (
                    <div key={r.marketplace} className="space-y-1.5">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-slate-400 w-4">#{idx + 1}</span>
                          <span className="font-bold text-slate-900">{r.marketplaceName}</span>
                          <span className="hidden sm:inline text-[11px] text-slate-500">({r.categoryLabel})</span>
                        </div>
                        <div className="flex items-center gap-4 font-mono tabular-nums pl-6 sm:pl-0">
                          <span className="text-rose-600 font-semibold">
                            -${r.totalMarketplaceFees.toFixed(2)} ({r.effectiveFeeRatePct.toFixed(1)}%)
                          </span>
                          <span className="text-emerald-700 font-bold min-w-[92px] text-right">
                            {r.netProfit !== null ? `${fmtUsd(r.netProfit)} net` : "unknown net"}
                          </span>
                        </div>
                      </div>
                      <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                        <div
                          style={{ width: `${feePct}%` }}
                          className="h-full bg-rose-500 transition-all duration-300"
                          title={`Marketplace Fees: $${r.totalMarketplaceFees.toFixed(2)}`}
                        />
                        <div
                          style={{ width: `${costPct}%` }}
                          className="h-full bg-slate-400 transition-all duration-300"
                          title={`Known Costs: $${knownCost.toFixed(2)}`}
                        />
                        {r.netProfit !== null ? (
                          <div
                            style={{ width: `${profitPct}%` }}
                            className="h-full bg-emerald-500 transition-all duration-300"
                            title={`Net Profit: $${r.netProfit.toFixed(2)}`}
                          />
                        ) : (
                          <div
                            style={{ width: `${Math.max(0, 100 - feePct - costPct)}%` }}
                            className="h-full bg-amber-200/80 transition-all duration-300"
                            title="Unknown costs present"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((r, idx) => {
                const style = CHANNEL_COLORS[r.marketplace] ?? CHANNEL_COLORS.amazon;
                return (
                  <div
                    key={r.marketplace}
                    className={`rounded-2xl border bg-white p-5 shadow-sm flex flex-col justify-between transition-all ${
                      idx === 0 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                            <h4 className="font-bold text-slate-900 text-base">{r.marketplaceName}</h4>
                            {idx === 0 && (
                              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold uppercase">
                                Lowest Fee
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{r.categoryLabel}</p>
                        </div>
                      </div>

                      <dl className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-600">Referral / Commission</dt>
                          <dd className="font-mono font-medium text-slate-900 tabular-nums">${r.referralFee.toFixed(2)}</dd>
                        </div>
                        {r.perOrderFee > 0 && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">Per-Order Fee</dt>
                            <dd className="font-mono font-medium text-slate-900 tabular-nums">${r.perOrderFee.toFixed(2)}</dd>
                          </div>
                        )}
                        {r.listingFee > 0 && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">Listing Fee</dt>
                            <dd className="font-mono font-medium text-slate-900 tabular-nums">${r.listingFee.toFixed(2)}</dd>
                          </div>
                        )}
                        {r.paymentProcessingFee > 0 && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">Payment Processing</dt>
                            <dd className="font-mono font-medium text-slate-900 tabular-nums">${r.paymentProcessingFee.toFixed(2)}</dd>
                          </div>
                        )}
                        {r.offsiteAdsFee > 0 && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-amber-700 font-medium">Etsy Offsite Ads</dt>
                            <dd className="font-mono font-semibold text-amber-700 tabular-nums">${r.offsiteAdsFee.toFixed(2)}</dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 font-semibold">
                          <dt className="text-slate-900">Total Channel Fees</dt>
                          <dd className="font-mono text-rose-600 tabular-nums">
                            ${r.totalMarketplaceFees.toFixed(2)} ({r.effectiveFeeRatePct.toFixed(2)}%)
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 font-bold text-sm pt-1">
                          <dt className="text-slate-900">Net Profit / Order</dt>
                          <dd
                            className={`font-mono tabular-nums ${
                              r.netProfit === null
                                ? "text-amber-700 text-xs"
                                : r.netProfit >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                            }`}
                          >
                            {r.netProfit !== null
                              ? `${fmtUsd(r.netProfit)} (${r.netMarginPct?.toFixed(1)}%)`
                              : "unknown"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Verified {r.verifiedAt}</span>
                      <a
                        href={r.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
                      >
                        Official source <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <section id="sources" className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-600" />
                <h2 className="font-bold text-slate-900 text-lg">Official Source Audit</h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Every rate carries an official marketplace fee-page URL and a verification date. Fees change, so confirm the live schedule before you list.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-mono text-slate-700">
              schema {DATASET.schemaVersion}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Marketplace</th>
                  <th className="py-3 px-4">Monthly Plan</th>
                  <th className="py-3 px-4">Processing / Fixed</th>
                  <th className="py-3 px-4">Fulfillment</th>
                  <th className="py-3 px-4">Verified</th>
                  <th className="py-3 px-4 text-right">Official Schedule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DATASET.marketplaces.map((m) => (
                  <tr key={m.slug} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-800">{fmtMonthly(m.accountFeeMonthly)}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">
                      {m.paymentProcessingPct
                        ? `${m.paymentProcessingPct}% + $${(m.paymentProcessingFlat ?? 0).toFixed(2)}`
                        : m.perOrderFee
                          ? `$${m.smallOrderFee?.amount.toFixed(2)} (≤$${m.smallOrderFee?.upTo}) / $${m.perOrderFee.toFixed(2)}`
                          : "Bundled"}
                      {m.listingFee ? ` + $${m.listingFee.toFixed(2)} listing` : ""}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {m.fulfillmentFeeDefault === null ? "unknown" : `$${m.fulfillmentFeeDefault.toFixed(2)}`}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">{m.verifiedAt}</td>
                    <td className="py-3 px-4 text-right">
                      <a
                        href={m.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                      >
                        Source <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="mcp" className="rounded-2xl border border-slate-800 bg-slate-950 text-slate-100 shadow-lg overflow-hidden">
          <div className="p-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <h2 className="font-bold text-white text-lg">MCP Server &amp; Observation Inspector</h2>
              </div>
              <p className="text-xs text-slate-400">
                JSON payloads matching the stdio MCP server for your current calculator inputs.
              </p>
            </div>
            <div className="flex flex-wrap items-center rounded-lg bg-slate-900 border border-slate-800 p-1 text-xs font-mono">
              {(["calculate_margin", "get_fees", "observations"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMcpTab(t)}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    mcpTab === t ? "bg-emerald-600 text-white font-semibold" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-6 border-b lg:border-b-0 lg:border-r border-slate-800">
              <pre className="font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed max-h-80">
                {mcpPreviewJson}
              </pre>
            </div>
            <div className="lg:col-span-4 p-6 bg-slate-900/50 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase tracking-wider">
                <Code2 className="h-4 w-4 text-sky-400" />
                <span>Stdio MCP Tools Exposed</span>
              </div>
              <ul className="space-y-3 text-xs">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <code className="font-mono text-white font-semibold">get_fees</code>
                    <p className="text-slate-400 mt-0.5">Filter by marketplace or category and return the published schedules.</p>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <code className="font-mono text-white font-semibold">calculate_margin</code>
                    <p className="text-slate-400 mt-0.5">Itemized fees, net profit, and observations. Unknown costs stay null.</p>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <code className="font-mono text-white font-semibold">compare_marketplaces</code>
                    <p className="text-slate-400 mt-0.5">Ranks all 6 US marketplaces side by side for any SKU.</p>
                  </div>
                </li>
              </ul>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
                <div className="text-slate-500 mb-1"># Run local stdio MCP server</div>
                <div>node packages/mcp-server/src/server.ts</div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950">
          <p className="font-semibold">Fees change. Verify with the marketplace.</p>
          <p className="mt-1 text-amber-900">
            OpenFeeLedger publishes dated snapshots of official US fee pages. Category rules, promotions, and fulfillment charges can change after the verification date. Always confirm the live schedule on the marketplace before you price or list a product. This calculator is not tax, legal, or accounting advice.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">OpenFeeLedger</span>
            {" "}· Open-source marketplace fee dataset and calculator
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-emerald-700">
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>
            <a href={MARKETPLACE_BETA_URL} target="_blank" rel="noreferrer" className="font-semibold text-slate-700 hover:text-emerald-700">
              MarketplaceBeta
            </a>
            <span>Apache-2.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
