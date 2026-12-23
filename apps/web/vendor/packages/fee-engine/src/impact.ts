import { z } from "zod";
import { money, percentage, cents, dollars, bps, charge, asPercent } from "./money.ts";

export const amazonNotice =
  "https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027";
export const maxRows = 5000;
export const skuSchema = z.strictObject({
  sku: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[^\x00-\x1f\x7f]+$/),
  monthlyUnits: z.number().int().min(0).max(1_000_000),
  salePrice: money.positive(),
  referralPct: percentage,
  cogs: money,
  adSpend: money,
  otherCost: money,
  oldFulfillment: money,
  newFulfillment: money,
  targetMarginPct: percentage,
});
export type Sku = z.infer<typeof skuSchema>;
export const columns = Object.keys(skuSchema.shape) as (keyof Sku)[];
export const validSku = skuSchema.refine((r) => bps(r.referralPct) + bps(r.targetMarginPct) < 10000, {
  message: "Referral and target must total less than 100%",
  path: ["targetMarginPct"],
});
export const impactQuery = z.strictObject({
  rows: z
    .array(validSku)
    .min(1)
    .max(100)
    .describe(
      "One record per unique SKU. All dollar values per unit in USD. Enter 15 for 15%. Use seller-specific comparable old and new FBA fees.",
    ),
});

export const sample: Sku[] = [
  {
    sku: "DESK-01",
    monthlyUnits: 200,
    salePrice: 25,
    referralPct: 15,
    cogs: 10,
    adSpend: 1,
    otherCost: 0,
    oldFulfillment: 5,
    newFulfillment: 5.5,
    targetMarginPct: 20,
  },
  {
    sku: "TRAY-02",
    monthlyUnits: 75,
    salePrice: 39.99,
    referralPct: 15,
    cogs: 9,
    adSpend: 3,
    otherCost: 1.5,
    oldFulfillment: 5.25,
    newFulfillment: 5.1,
    targetMarginPct: 20,
  },
  {
    sku: "BIN-03",
    monthlyUnits: 130,
    salePrice: 24,
    referralPct: 15,
    cogs: 9,
    adSpend: 2,
    otherCost: 0.8,
    oldFulfillment: 4.9,
    newFulfillment: 5.15,
    targetMarginPct: 20,
  },
  {
    sku: "CLIP-04",
    monthlyUnits: 400,
    salePrice: 12,
    referralPct: 15,
    cogs: 2,
    adSpend: 0,
    otherCost: 0.2,
    oldFulfillment: 3.4,
    newFulfillment: 3.4,
    targetMarginPct: 25,
  },
];

export const assumptions = [
  "January 15, 2027 scenario using your fulfillment inputs. No automatic Amazon rate lookup.",
  "One unit per order, flat referral rate, fixed per-unit expenses and unchanged monthly volume. No automatic taxes, tier changes or minimums.",
  "Target price preserves current price if sufficient. Check size and price tiers before repricing.",
];

function project(row: Sku) {
  const price = cents(row.salePrice);
  const fixed = cents(row.cogs) + cents(row.adSpend) + cents(row.otherCost);
  const fee = charge(price, row.referralPct);
  const oldValue = price - fee - fixed - cents(row.oldFulfillment);
  const newValue = price - fee - fixed - cents(row.newFulfillment);
  const target = bps(row.targetMarginPct);
  const meets = (profit: number, amount: number) => profit * 10000 >= amount * target;
  const below = !meets(newValue, price);
  const denominator = 10000 - bps(row.referralPct) - target;
  const newCosts = fixed + cents(row.newFulfillment);
  let suggestion = price;
  if (below) {
    suggestion = Math.ceil((newCosts * 10000) / denominator);
    // A half-cent cushion covers any adverse rounding in the percentage fee.
    if (!meets(suggestion - charge(suggestion, row.referralPct) - newCosts, suggestion)) {
      suggestion = Math.ceil((newCosts * 10000 + 5000) / denominator);
    }
  }
  const monthly = (newValue - oldValue) * row.monthlyUnits;
  if (!Number.isSafeInteger(monthly * 12) || !Number.isSafeInteger(suggestion * 10000))
    throw new Error("Amount exceeds calculation limits");
  return {
    ...row,
    status: below ? (meets(oldValue, price) ? "Newly below" : "Below target") : "Meets target",
    oldContribution: dollars(oldValue),
    newContribution: dollars(newValue),
    oldMarginPct: asPercent(oldValue, price),
    newMarginPct: asPercent(newValue, price),
    perUnitChange: dollars(newValue - oldValue),
    monthlyChange: dollars(monthly),
    annualChange: dollars(monthly * 12),
    targetPrice: dollars(suggestion),
  };
}
export type Projection = ReturnType<typeof project> & { record: number };
export type Problem = { row: number; sku: string; reason: string };
export type InputRow = { row: number; values: Record<string, unknown>; problem?: string };

export function analyzeRows(inputs: InputRow[]) {
  if (!inputs.length || inputs.length > maxRows) throw new Error("Provide 1 to " + maxRows + " SKU rows.");
  const counts = new Map<string, number>();
  const entries = inputs.map((i) => {
    const sku = typeof i.values.sku === "string" ? i.values.sku.trim() : "";
    if (sku) counts.set(sku, (counts.get(sku) ?? 0) + 1);
    return { ...i, sku };
  });
  const problems: Problem[] = [];
  const results: Projection[] = [];
  let losses = 0,
    gains = 0,
    below = 0,
    newlyBelow = 0;
  for (const { row, values, sku, problem } of entries) {
    const reason =
      problem ?? ((counts.get(sku) ?? 0) > 1 ? "Duplicate SKU, check every occurrence" : undefined);
    if (reason) {
      problems.push({ row, sku, reason });
      continue;
    }
    const parsed = validSku.safeParse(values);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((i) =>
        i.code === "custom" ? i.message : "Check " + i.path.join("."),
      );
      problems.push({ row, sku, reason: [...new Set(fields)].join(", ") });
      continue;
    }
    const result = project(parsed.data);
    if (result.status !== "Meets target") below++;
    if (result.status === "Newly below") newlyBelow++;
    const change = cents(result.monthlyChange);
    if (change < 0) losses -= change;
    else gains += change;
    if (!Number.isSafeInteger((losses + gains) * 12))
      throw new Error("Combined amounts too large. Split the catalog into smaller batches.");
    results.push({ ...result, record: row });
  }
  results.sort((a, b) => a.monthlyChange - b.monthlyChange || a.sku.localeCompare(b.sku));
  return {
    basis: "estimated",
    currency: "USD",
    formulaVersion: "1.0.0",
    effectiveDate: "2027-01-15",
    sourceUrl: amazonNotice,
    assumptions,
    summary: {
      complete: results.length,
      excluded: problems.length,
      below,
      newlyBelow,
      monthlyLoss: results.length ? dollars(losses) : null,
      monthlyGain: results.length ? dollars(gains) : null,
      monthlyChange: results.length ? dollars(gains - losses) : null,
      annualChange: results.length ? dollars((gains - losses) * 12) : null,
    },
    results,
    problems,
  };
}
export type Analysis = ReturnType<typeof analyzeRows>;
