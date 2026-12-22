import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCatalog, templateCsv, exportCsv, errorCsv, maxBytes } from "./catalog.ts";
import { analyzeRows, sample, maxRows } from "./impact.ts";
import Papa from "papaparse";
const header = templateCsv();
const catalog = (...rows: string[]) => analyzeCatalog([header, ...rows].join("\n"));
const line = "DESK-01,200,25,15,10,1,0,5,5.50,20";
test("Reproduces pilot workbook with losses and gains separated", () => {
  const a = analyzeCatalog(templateCsv(true));
  assert.deepEqual(a.summary, {
    complete: 4,
    excluded: 0,
    below: 2,
    newlyBelow: 1,
    monthlyLoss: 132.5,
    monthlyGain: 11.25,
    monthlyChange: -121.25,
    annualChange: -1455,
  });
  const r = a.results[0];
  assert.equal(r.sku, "DESK-01");
  assert.equal(r.status, "Newly below");
  assert.equal(r.oldMarginPct, 21);
  assert.equal(r.newMarginPct, 19);
  assert.equal(r.oldContribution, 5.25);
  assert.equal(r.newContribution, 4.75);
  assert.equal(r.targetPrice, 25.39);
  assert.equal(r.monthlyChange, -100);
  assert.equal(a.results.at(-1)?.targetPrice, 39.99);
});
test("TSV with BOM, pasted percentages, quoted SKUs and reordered columns", () => {
  const tsv =
    "\uFEFF" +
    [header, line.replace("15,", "15%,")].map((s) => s.split(",").reverse().join("\t")).join("\r\n");
  assert.equal(analyzeCatalog(tsv).results[0].targetPrice, 25.39);
  assert.equal(catalog(line.replace("DESK-01", '"00,001"')).results[0].sku, "00,001");
});
test("Invalid rows, including every duplicate, are excluded with record references", () => {
  const data = catalog(
    line,
    line.replace("DESK-01", " DESK-01 "),
    "BAD,1,1",
    "MISS,1,1,1,1,,1,1,1,1",
    "INVALID,1,1,80,1,1,1,1,1,20",
    line.replace("DESK-01", "ok"),
  );
  assert.equal(data.summary.excluded, 5);
  assert.equal(data.summary.monthlyChange, -100);
  assert.deepEqual(
    data.problems.map((p) => p.row),
    [2, 3, 4, 5, 6],
  );
  assert.match(errorCsv(data), /Duplicate SKU/);
  assert.match(errorCsv(data), /adSpend/);
  assert.match(errorCsv(data), /less than 100/);
  const invalid = catalog("ERR,-1,1,2,3,4,5,6,7,8");
  assert.equal(invalid.summary.monthlyChange, null);
  assert.equal(invalid.summary.monthlyLoss, null);
});
test("Rejects invalid files and enforces sizes without silently truncating", () => {
  for (const s of [
    "",
    header,
    header + ",sku\n" + line,
    "sku,price\nA,20",
    header + '\n"oops',
    "\u0000",
    "x".repeat(maxBytes + 1),
  ])
    assert.throws(() => analyzeCatalog(s));
  const rows = Array.from({ length: maxRows }, (_, i) => line.replace("DESK-01", String(i)));
  assert.equal(catalog(...rows).summary.complete, maxRows);
  assert.throws(() => catalog(...rows, line), /Limit/);
});
test("Exports spreadsheet-safe text without converting negative amounts to text", () => {
  const attack = line.replace("DESK-01", "=2+2");
  const csv = Papa.parse<string[]>(exportCsv(catalog(attack))).data;
  assert.equal(csv[1][0], "'=2+2");
  assert.ok(csv[1].includes("-100"));
  assert.match(errorCsv(catalog(attack, attack)), /'=2\+2/);
});
test("Projected target prices satisfy the requested margin under cent rounding", () => {
  const rows = Array.from({ length: 1000 }, (_, i) => ({
    row: i + 1,
    values: {
      ...sample[0],
      sku: "r" + i,
      salePrice: 0.01,
      referralPct: (i % 23) + 0.1,
      targetMarginPct: i % 55,
      cogs: i / 100,
    },
  }));
  const { results } = analyzeRows(rows);
  assert.equal(results.length, 1000);
  for (const r of results) {
    const price = Math.round(r.targetPrice * 100);
    const fee = Math.floor((price * Math.round(r.referralPct * 100) + 5000) / 10000);
    const fixed = Math.round((r.cogs + r.adSpend + r.otherCost + r.newFulfillment) * 100);
    assert.ok((price - fee - fixed) * 100 >= price * r.targetMarginPct);
  }
});
