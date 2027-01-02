"use client";
import { useState } from "react";
import Link from "next/link";
import {
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpRight,
  Trophy,
  CirclePercent,
  ArrowLeftRight,
  LayoutList,
  ChartBar,
  Settings2,
  Boxes,
  Lightbulb,
  ArrowUpDown,
  CircleHelp,
  ChevronRight,
  Download,
  Info,
  Calculator,
  ChartNoAxesCombined,
  ShieldCheck,
  CalendarDays,
  Code2,
} from "lucide-react";
import Papa from "papaparse";
import { DATASET, compareMarketplaces, type ComparisonInput, type FeeBreakdown } from "@/lib/fee-engine";
import { targetPrice } from "@shared/fee-engine/engine";
import { comparisonQuery, channels } from "@shared/fee-engine/inputs";
import { downloadCsv, usd, pct } from "@/lib/format";
import { Contours, Gauge, Distribution } from "./Metrics";
import ChannelMark from "./ChannelMark";

const categories = {
  general: "General / Home goods",
  apparel: "Clothing & apparel",
  beauty: "Beauty & personal care",
  electronics: "Consumer electronics",
  "electronics-accessories": "Electronics accessories",
  collectibles: "Collectibles & cards",
  furniture: "Furniture",
  kitchen: "Kitchen",
  toys: "Toys & games",
  pets: "Pet supplies",
  "pre-owned": "Pre-owned",
  jewelry: "Jewelry",
  watches: "Watches",
};
const presets = [
  { label: "Home goods", price: "39.99", cost: "8.50", shipping: "5.25", category: "general" },
  { label: "Desk organizer", price: "14.00", cost: "4.25", shipping: "3.90", category: "general" },
  { label: "Premium apparel", price: "85.00", cost: "21.00", shipping: "6.50", category: "apparel" },
];
function defaults(p = presets[0]) {
  return {
    salePrice: p.price,
    category: p.category,
    cogs: p.cost,
    fulfillmentCost: p.shipping,
    adSpend: "0",
    buyerShipping: "0",
    salesTax: "0",
    shopifyPlan: "basic",
    shopifyMonthlyOrders: "",
    etsyOffsiteAds: "none",
    external: false,
    gatewayFee: "",
    saleDate: "",
    tiktokPromotion: "",
  };
}
function read(v: string) {
  return v.trim() === "" ? null : Number(v);
}
type Overrides = Record<string, Record<string, string>>;
const costNames = { cogs: "Product cost", fulfillmentCost: "Fulfillment", adSpend: "Ad spend" };
const fields = Object.keys(costNames) as (keyof typeof costNames)[];
const promotion = DATASET.marketplaces.find((m) => m.slug === "tiktok-shop")!.highValuePromotion!;
function argumentsFor(form: ReturnType<typeof defaults>, overrides: Overrides) {
  const adjustments = Object.fromEntries(
    Object.entries(overrides).map(([k, o]) => [
      k,
      Object.fromEntries(Object.entries(o).map(([field, v]) => [field, read(v)])),
    ]),
  );
  return comparisonQuery.safeParse({
    salePrice: read(form.salePrice),
    category: form.category,
    cogs: read(form.cogs),
    fulfillmentCost: read(form.fulfillmentCost),
    adSpend: read(form.adSpend),
    buyerShipping: read(form.buyerShipping),
    salesTax: read(form.salesTax),
    shopifyPlan: form.shopifyPlan,
    shopifyThirdPartyGateway: form.external,
    etsyOffsiteAds: form.etsyOffsiteAds,
    ...(form.external ? { gatewayFee: read(form.gatewayFee) } : {}),
    ...(form.shopifyMonthlyOrders ? { shopifyMonthlyOrders: read(form.shopifyMonthlyOrders) } : {}),
    ...(form.saleDate ? { saleDate: form.saleDate } : {}),
    ...(form.tiktokPromotion ? { tiktokPromotion: form.tiktokPromotion } : {}),
    ...(Object.keys(adjustments).length ? { overrides: adjustments } : {}),
  });
}
function Money({
  label,
  value,
  onChange,
  required = false,
  suffix,
  positive = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  suffix?: string;
  positive?: boolean;
}) {
  return (
    <label>
      {label}
      <span className="field">
        {!suffix && <span>$</span>}
        <input
          aria-label={label}
          type="number"
          inputMode="decimal"
          min={positive ? 0.01 : 0}
          max={suffix ? 99.99 : 1000000}
          step="0.01"
          required={required}
          placeholder={required ? "Required" : "Unknown"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <span>{suffix}</span>}
      </span>
    </label>
  );
}
function Help({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="help" tabIndex={0} role="note" aria-label={label}>
      <CircleHelp size={14} />
      <span>{children}</span>
    </span>
  );
}

function Overview({
  best,
  fees,
  spread,
}: {
  best: FeeBreakdown | undefined;
  fees: number[];
  spread: number | null;
}) {
  const margin = best?.netMarginPct ?? null;
  return (
    <div className="stats overview" aria-live="polite">
      <div className="metric feature">
        <Contours />
        <div className="metricTitle">
          <Trophy />
          Highest contribution
        </div>
        <strong className={best && best.netProfit! < 0 ? "loss" : ""}>
          {best ? usd(best.netProfit) : "Unknown"}
        </strong>
        <small>
          {best ? (
            <>
              <ChannelMark id={best.marketplace} />
              {best.shortName} <span>·</span> per order
            </>
          ) : (
            "Enter all costs"
          )}
        </small>
      </div>
      <div className="metric">
        <div className="metricTitle">
          <CirclePercent />
          Contribution margin
        </div>
        <strong
          className={margin !== null && margin < 0 ? "loss" : best && best.grossRevenue >= 1000 ? "long" : ""}
        >
          {pct(margin)}
        </strong>
        <small>{best ? best.shortName + " · " + usd(best.grossRevenue) + " sale" : "Missing costs"}</small>
        {margin !== null && margin >= 0 && <Gauge value={margin} />}
      </div>
      <div className="metric">
        <div className="metricTitle">
          <ArrowLeftRight />
          Fee spread{" "}
          <Help label="Fee spread definition">
            Highest fee total minus the lowest, before product, ad and fulfillment costs.
          </Help>
        </div>
        <strong className={usd(spread).length > 7 ? "long" : ""}>{usd(spread)}</strong>
        <small>
          {spread !== null ? usd(Math.min(...fees)) + " to " + usd(Math.max(...fees)) : "Missing fees"}
        </small>
        {spread !== null && <Distribution fees={fees} />}
      </div>
    </div>
  );
}
function Bar({ value, low, high }: { value: number | null; low: number; high: number }) {
  const scale = high - low || 1;
  return (
    <span className="valueBar" aria-hidden="true">
      {low < 0 && <i style={{ left: (100 * -low) / scale + "%" }} />}
      {value !== null && (
        <b
          className={value < 0 ? "negative" : ""}
          style={{
            left: (100 * (Math.min(0, value) - low)) / scale + "%",
            width: (100 * Math.abs(value)) / scale + "%",
          }}
        />
      )}
    </span>
  );
}
function Split({ r }: { r: FeeBreakdown }) {
  const complete = r.cogs !== null && r.fulfillmentCost !== null && r.adSpend !== null;
  const knownCosts = (r.cogs ?? 0) + (r.fulfillmentCost ?? 0) + (r.adSpend ?? 0);
  const fees = Math.min(100, (r.knownMarketplaceFees / r.grossRevenue) * 100);
  const expenses = Math.min(100 - fees, (knownCosts / r.grossRevenue) * 100);
  return (
    <span className="orderBar">
      <span className="split" aria-hidden="true">
        {fees > 0 && <i className="feeSlice" style={{ width: fees + "%" }} />}
        {expenses > 0 && <i className="costSlice" style={{ width: expenses + "%" }} />}
        {r.netProfit !== null && r.netProfit > 0 && <i className="profitSlice" style={{ flex: 1 }} />}
      </span>
      <span className="orderAmounts">
        <span>
          Fees <b>{usd(r.totalMarketplaceFees)}</b>
        </span>
        <span>
          Costs <b>{usd(complete ? knownCosts : null)}</b>
        </span>
        <span>
          Contribution <b>{usd(r.netProfit)}</b>
        </span>
      </span>
    </span>
  );
}
function Breakdown({
  r,
  request,
  overrides,
  change,
  clear,
}: {
  r: FeeBreakdown;
  request: ComparisonInput;
  overrides: Overrides;
  change: (field: string, v: string) => void;
  clear: () => void;
}) {
  const [target, setTarget] = useState("20");
  const { overrides: custom, ...shared } = request;
  const marketplace = channels.find((k) => k === r.marketplace)!;
  const query = { ...shared, ...custom?.[marketplace], marketplace, category: r.categorySlug };
  const valid =
    target !== "" && +target >= 0 && +target <= 99.99 && Number.isInteger(Number((+target * 100).toFixed(8)));
  const price = valid ? targetPrice(DATASET, { ...query, targetMarginPct: +target }) : null;
  const lines: [string, number | null][] = [
    ["Referral or surcharge", r.referralFee],
    ["Order fee", r.perOrderFee],
    ["Listing", r.listingFee],
    ["Processing", r.paymentProcessingFee],
    ["Offsite Ads", r.offsiteAdsFee],
    ["Plan per order", r.planPerOrder],
  ];
  return (
    <div className="breakdown">
      <div className="breakGrid">
        <div>
          <h3>Fee breakdown</h3>
          <p className="hint">
            {r.categoryLabel} · {usd(r.feeBase)} fee base
          </p>
          <dl>
            {lines
              .filter(([, v]) => v !== 0)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{usd(v)}</dd>
                </div>
              ))}
            <div>
              <dt>After fees</dt>
              <dd>{usd(r.netAfterMarketplaceFees)}</dd>
            </div>
            <div>
              <dt>Margin</dt>
              <dd>{pct(r.netMarginPct)}</dd>
            </div>
          </dl>
          <a className="textLink" target="_blank" href={r.sourceUrl} rel="noreferrer">
            Source · {r.verifiedAt}
            <ArrowUpRight size={14} />
          </a>
        </div>
        <div>
          <div className="between">
            <h3>{r.shortName} costs</h3>
            <button className="linkBtn" disabled={!overrides[r.marketplace]} onClick={clear}>
              Use shared
            </button>
          </div>
          <div className="pair">
            {fields.map((key) => (
              <Money
                key={key}
                label={costNames[key]}
                value={overrides[r.marketplace]?.[key] ?? String(request[key] ?? "")}
                onChange={(v) => change(key, v)}
              />
            ))}
            <Money label="Target margin" suffix="%" value={target} onChange={setTarget} />
          </div>
          <p className="target">
            {price?.price != null
              ? "Price to meet target at or above current price · " + usd(price.price)
              : (price?.reason ?? "Enter a target from 0 to 99.99%.")}
          </p>
        </div>
      </div>
      {r.unconfirmedFields.length > 0 && (
        <p>
          Known subtotal {usd(r.contributionBeforeUnconfirmed)} · Missing {r.unconfirmedFields.join(", ")}
        </p>
      )}
      {r.warnings.map((w) => (
        <p className="hint" key={w}>
          {w}
        </p>
      ))}
      <details>
        <summary>
          <Code2 size={15} /> MCP request and estimate
        </summary>
        <pre>
          {JSON.stringify(
            {
              tool: "calculate_margin",
              arguments: query,
              result: {
                totalMarketplaceFees: r.totalMarketplaceFees,
                netProfit: r.netProfit,
                netMarginPct: r.netMarginPct,
                unconfirmedFields: r.unconfirmedFields,
              },
            },
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  );
}
export default function FeeCalculatorClient({
  initial,
}: {
  initial?: Partial<ReturnType<typeof defaults>>;
}) {
  const [form, set] = useState({ ...defaults(), ...initial });
  const [overrides, setOverrides] = useState<Overrides>({});
  const [expanded, expand] = useState("");
  const [display, setDisplay] = useState<"table" | "chart">("table");
  const [sort, setSort] = useState("profit");
  const parsed = argumentsFor(form, overrides);
  const request = parsed.success ? parsed.data : null;
  const incompletePromo = form.tiktokPromotion && !form.saleDate;
  const results = request && !incompletePromo ? compareMarketplaces(DATASET, request) : [];
  const fees = results.flatMap((r) => (r.totalMarketplaceFees === null ? [] : [r.totalMarketplaceFees]));
  const spread = fees.length === results.length && fees.length ? Math.max(...fees) - Math.min(...fees) : null;
  const ranked = results.filter((r) => r.netProfit !== null).sort((a, b) => b.netProfit! - a.netProfit!);
  const best = ranked[0];
  const store = ranked.find((r) => r.marketplace === "shopify");
  const marketplaceBest = ranked.find((r) => r.marketplace !== "shopify");
  if (sort === "profit") results.sort((a, b) => (b.netProfit ?? -Infinity) - (a.netProfit ?? -Infinity));
  if (sort === "margin")
    results.sort((a, b) => (b.netMarginPct ?? -Infinity) - (a.netMarginPct ?? -Infinity));
  const chart = display === "chart";
  const measure = sort === "fees" ? "totalMarketplaceFees" : sort === "margin" ? "netMarginPct" : "netProfit";
  const domain = results.map((r) => r[measure] ?? 0);
  const low = Math.min(0, ...domain),
    high = Math.max(0, ...domain);
  const chartLabel = sort === "fees" ? "Fees" : sort === "margin" ? "Margin" : "Contribution";
  const setField = (key: string) => (value: string) => set({ ...form, [key]: value });
  function reset(i = 0) {
    set(defaults(presets[i]));
    setOverrides({});
    expand("");
    setSort("profit");
    setDisplay("table");
  }
  function exportComparison() {
    const records = results.map((r) => ({
      channel: r.shortName,
      category: r.categoryLabel,
      approximate: r.approximateCategory,
      revenue: r.grossRevenue,
      fees: r.totalMarketplaceFees,
      contribution: r.netProfit,
      marginPct: r.netMarginPct,
      unknown: r.unconfirmedFields.join(", "),
      assumptions: r.warnings.join(" "),
      verified: r.verifiedAt,
      source: r.sourceUrl,
    }));
    downloadCsv("channel-estimates.csv", Papa.unparse(records, { escapeFormulae: true }));
  }
  const promos = promotion.groups.filter((g) => g.category === form.category);
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Marketplace fee calculator</h1>
          <p>Compare estimated fees and contribution margins across six US sales channels.</p>
        </div>
        <div className="inlineControls pageActions">
          <button
            className="btn"
            disabled={!results.length}
            onClick={exportComparison}
            aria-label="Export comparison CSV"
          >
            <Download size={16} />
            Export CSV
          </button>
          <Link href="/amazon-2027" className="btn primary">
            <ChartNoAxesCombined size={17} /> Analyze Amazon SKUs
          </Link>
        </div>{" "}
      </div>
      <div className="calcGrid">
        <aside className="panel sidebar">
          <div className="between">
            <h2>
              <SlidersHorizontal /> Order details
            </h2>
            <button className="linkBtn" onClick={() => reset()}>
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
          <div className="formFields">
            <div className="pair">
              <Money
                label="Item price"
                value={form.salePrice}
                onChange={setField("salePrice")}
                positive
                required
              />
              <Money
                label="Buyer shipping"
                value={form.buyerShipping}
                onChange={setField("buyerShipping")}
                required
              />
            </div>
            <label>
              Product category
              <select
                value={form.category}
                onChange={(e) => set({ ...form, category: e.target.value, tiktokPromotion: "" })}
              >
                {Object.entries(categories).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <a className="mobileResult" href="#comparison">
              <span>
                <small>
                  {best
                    ? "Estimated contribution"
                    : request && !incompletePromo
                      ? "Enter all costs to see contribution"
                      : "Check your inputs"}
                </small>
                {ranked.slice(0, 2).map((r) => (
                  <span key={r.shortName} className={r.netProfit! < 0 ? "block loss" : "block"}>
                    {r.shortName} · {usd(r.netProfit)}
                  </span>
                ))}
              </span>{" "}
              <ChevronDown size={16} />
            </a>
            <div className="divider"></div>
            <div>
              <h3>
                <Boxes size={17} />
                Per-order costs{" "}
                <Help label="Missing costs">
                  Leave a cost blank if unknown. Enter 0 only if the cost is zero.
                </Help>
              </h3>
            </div>
            <div className="pair">
              <Money label="Product cost" value={form.cogs} onChange={setField("cogs")} />
              <Money
                label="Fulfillment"
                value={form.fulfillmentCost}
                onChange={setField("fulfillmentCost")}
              />
              <Money label="Ad spend" value={form.adSpend} onChange={setField("adSpend")} />
              <Money label="Buyer sales tax" value={form.salesTax} onChange={setField("salesTax")} required />
            </div>
            <details className="settings">
              <summary>
                <Settings2 size={17} /> Channel settings <ChevronDown size={16} />
              </summary>
              <div className="formFields">
                <label>
                  Shopify plan
                  <select value={form.shopifyPlan} onChange={(e) => setField("shopifyPlan")(e.target.value)}>
                    {Object.entries(DATASET.marketplaces.find((m) => m.slug === "shopify")!.plans!).map(
                      ([key, p]) => (
                        <option key={key} value={key}>
                          {p.label} · {usd(p.monthlyUsd)}/mo
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  Shopify orders per month
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Blank excludes subscription"
                    value={form.shopifyMonthlyOrders}
                    onChange={(e) => setField("shopifyMonthlyOrders")(e.target.value)}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.external}
                    onChange={(e) => set({ ...form, external: e.target.checked })}
                  />{" "}
                  External payment gateway
                </label>
                {form.external && (
                  <Money
                    label="External processor fee per order"
                    value={form.gatewayFee}
                    onChange={setField("gatewayFee")}
                  />
                )}
                <label>
                  Etsy Offsite Ads
                  <select
                    value={form.etsyOffsiteAds}
                    onChange={(e) => setField("etsyOffsiteAds")(e.target.value)}
                  >
                    <option value="none">No attribution</option>
                    <option value="under10k">15% · less than $10K</option>
                    <option value="over10k">12% · $10K or more</option>
                  </select>
                </label>
                {promos.length > 0 && (
                  <>
                    <label>
                      Confirmed TikTok promotion
                      <select
                        value={form.tiktokPromotion}
                        onChange={(e) => setField("tiktokPromotion")(e.target.value)}
                      >
                        <option value="">Use base rates</option>
                        {promos.map((g) => (
                          <option key={g.key} value={g.key}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {form.tiktokPromotion && (
                      <label>
                        TikTok fee date (GMT-8)
                        <input
                          type="date"
                          value={form.saleDate}
                          onChange={(e) => setField("saleDate")(e.target.value)}
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
            </details>
            <label>
              Sample orders
              <select value="" onChange={(e) => reset(Number(e.target.value))}>
                <option value="" disabled>
                  Load an example…
                </option>
                {presets.map((p, i) => (
                  <option key={p.label} value={i}>
                    {p.label} · ${p.price}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </aside>
        <section id="comparison" className="min-w-0">
          {!!results.length && <Overview best={best} fees={fees} spread={spread} />}
          <div className="panel comparison">
            <div className="between tableTop">
              <h2>Channel comparison</h2>
              <div className="inlineControls">
                <div className="viewToggle" role="group" aria-label="Comparison view">
                  <button
                    aria-label="Table view"
                    title="Table view"
                    aria-pressed={!chart}
                    onClick={() => setDisplay("table")}
                  >
                    <LayoutList size={17} />
                  </button>
                  <button
                    aria-label="Chart view"
                    title="Chart view"
                    aria-pressed={chart}
                    onClick={() => setDisplay("chart")}
                  >
                    <ChartBar size={17} />
                  </button>
                </div>
                <label className="sort">
                  <ArrowUpDown size={15} />
                  <select aria-label="Sort channels" value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="profit">Highest contribution</option>
                    <option value="fees">Lowest fees</option>
                    <option value="margin">Highest margin</option>
                  </select>
                </label>
              </div>
            </div>
            {!parsed.success && (
              <div className="error" role="alert">
                Check {parsed.error.issues[0].path.join(" → ")}. Use nonnegative USD amounts to the cent, a
                positive price and whole order counts.{" "}
                {parsed.error.issues[0].path[0] === "overrides" ? (
                  <button className="linkBtn" onClick={() => setOverrides({})}>
                    Clear custom costs
                  </button>
                ) : (
                  <button className="linkBtn" onClick={() => reset()}>
                    Reset inputs
                  </button>
                )}
              </div>
            )}
            {incompletePromo && (
              <p className="error" role="alert">
                Enter the TikTok fee date in Channel settings.
              </p>
            )}
            {!!results.length && (
              <>
                <div className={chart ? "chartMode" : "tableMode"}>
                  <div className="channelRow columnLabels">
                    <span>Channel</span>
                    {chart ? (
                      <>
                        <span>{chartLabel}</span>
                        <span>{sort === "margin" ? "%" : "USD"}</span>
                      </>
                    ) : (
                      <>
                        <span>Order split</span>
                        <span>Fees</span>
                        <span>Contribution</span>
                        <span>Margin</span>
                      </>
                    )}
                    <span />
                  </div>
                  {results.map((r) => (
                    <div className="channel" key={r.marketplace}>
                      <button
                        className="channelRow"
                        aria-expanded={expanded === r.marketplace}
                        onClick={() => expand(expanded === r.marketplace ? "" : r.marketplace)}
                      >
                        <span className="channelName">
                          <ChannelMark id={r.marketplace} />
                          <span>
                            {r.shortName}
                            {r.marketplace === "shopify" && <small>Direct store</small>}
                            {r.approximateCategory && <small>Approx. category</small>}
                            {overrides[r.marketplace] && <small>Custom costs</small>}
                          </span>
                        </span>
                        {chart ? (
                          <>
                            <Bar value={r[measure]} low={low} high={high} />
                            <strong className={(r[measure] ?? 0) < 0 ? "loss" : ""}>
                              {sort === "margin" ? pct(r.netMarginPct) : usd(r[measure])}
                            </strong>
                          </>
                        ) : (
                          <>
                            <Split r={r} />
                            <span>{usd(r.totalMarketplaceFees)}</span>
                            <strong
                              className={r.netProfit === null ? "unknown" : r.netProfit < 0 ? "loss" : "gain"}
                            >
                              {usd(r.netProfit)}
                              <small className="mobileMargin">{pct(r.netMarginPct)}</small>
                            </strong>
                            <span className={r.netMarginPct !== null && r.netMarginPct < 0 ? "loss" : ""}>
                              {pct(r.netMarginPct)}
                            </span>
                          </>
                        )}
                        <ChevronDown size={16} />
                      </button>
                      {expanded === r.marketplace && request && (
                        <Breakdown
                          r={r}
                          request={request}
                          overrides={overrides}
                          clear={() =>
                            setOverrides(
                              Object.fromEntries(
                                Object.entries(overrides).filter(([k]) => k !== r.marketplace),
                              ),
                            )
                          }
                          change={(field, v) =>
                            setOverrides({
                              ...overrides,
                              [r.marketplace]: { ...overrides[r.marketplace], [field]: v },
                            })
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="tableFoot">
                  {!chart && (
                    <div className="legend">
                      <span>Fees</span>
                      <span>Costs</span>
                      <span>Contribution</span>
                    </div>
                  )}
                  <p>Open a row to adjust costs or set a target margin.</p>
                </div>
              </>
            )}
          </div>
          {store && marketplaceBest && (
            <div className="insight">
              <span>
                <Lightbulb size={19} />
              </span>
              <div>
                <strong>
                  Shopify{" "}
                  {store.netProfit === marketplaceBest.netProfit
                    ? "ties"
                    : store.netProfit! > marketplaceBest.netProfit!
                      ? "leads"
                      : "trails"}{" "}
                  {marketplaceBest.shortName}
                  {store.netProfit !== marketplaceBest.netProfit &&
                    " by " + usd(Math.abs(store.netProfit! - marketplaceBest.netProfit!))}{" "}
                  per order.
                </strong>{" "}
                {request?.shopifyMonthlyOrders
                  ? "Includes " + usd(store.planPerOrder) + " per order for the Shopify plan."
                  : "Enter monthly volume in Channel settings to include Shopify’s subscription."}
              </div>
            </div>
          )}
          {best && ranked.length < 6 && (
            <p className="note">
              <Info />
              Only channels with complete costs are ranked by contribution.
            </p>
          )}
        </section>
      </div>
      <div className="assurances">
        <span>
          <ShieldCheck />
          Calculated in your browser
        </span>
        <span>
          <Calculator />
          USD per order
        </span>
        <Link href="/sources">
          <CalendarDays />
          Fee data · {DATASET.datasetVersion}
          <ChevronRight size={14} />
        </Link>
        <Link href="/compare/amazon-vs-tiktok-shop-25-2027">
          <ArrowLeftRight />
          Amazon vs TikTok on $25
          <ChevronRight size={14} />
        </Link>
        <Link href="/guides/jewelry-seller-fees-2026">
          <ArrowLeftRight />
          Jewelry seller fees
          <ChevronRight size={14} />
        </Link>
      </div>
    </>
  );
}
