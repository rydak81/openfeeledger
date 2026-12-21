import Papa from "papaparse";
import { analyzeRows, columns, maxRows, sample, type Analysis, type InputRow } from "./impact.ts";

export const maxBytes = 2 * 1024 * 1024;
const normalize = (s: string) => s.trim().toLowerCase().replace(/[ _-]/g, "");
const fields = new Map(columns.map((c) => [normalize(c), c]));
const pctFields = ["referralPct", "targetMarginPct"];

function parseCell(key: string, value: string) {
  const cell = value.trim();
  if (key === "sku") return cell;
  const number = pctFields.includes(key) ? cell.replace(/%$/, "") : cell;
  return /^(?:\d+|\d*\.\d{1,2})$/.test(number) ? Number(number) : null;
}

export function analyzeCatalog(text: string): Analysis {
  if (new TextEncoder().encode(text).length > maxBytes)
    throw new Error("File exceeds 2 MB. Split the catalog first.");
  if (!text.trim()) throw new Error("No data found. Use the template to add at least one SKU.");
  if (/[\u0000\ufffd]/.test(text)) throw new Error("Save the file as UTF-8 CSV or TSV.");
  const clean = text.replace(/^\uFEFF/, "");
  const delimiter = clean.split(/[\r\n]/, 1)[0].includes("\t") ? "\t" : ",";
  const inputs: InputRow[] = [];
  let header: string[] = [];
  let line = 0;
  Papa.parse<string[]>(clean, {
    delimiter,
    skipEmptyLines: true,
    step(record, parser) {
      line++;
      if (record.errors.length)
        throw new Error("Invalid quoting near record " + line + ". Save the file again as CSV.");
      const cells = record.data;
      if (line === 1) {
        header = cells.map((c) => fields.get(normalize(c)) ?? "");
        const missing = columns.filter((c) => !header.includes(c));
        if (missing.length)
          throw new Error("Missing columns — " + missing.join(", ") + ". Use the template headers.");
        if (header.length !== columns.length)
          throw new Error("Extra or repeated columns. Include only the ten template fields.");
        return;
      }
      if (inputs.length >= maxRows) {
        parser.abort();
        throw new Error("Limit of " + maxRows + " rows exceeded. Split the file and retry.");
      }
      const values = Object.fromEntries(header.map((h, i) => [h, parseCell(h, cells[i] ?? "")]));
      const problem = cells.length === header.length ? undefined : "Expected " + header.length + " fields";
      inputs.push({ row: line, values, problem });
    },
  });
  return analyzeRows(inputs);
}

function csv(rows: (string | number)[][]) {
  // Quote potentially active spreadsheet strings. Numeric losses remain numbers.
  return Papa.unparse(rows, { escapeFormulae: /^[\s\uFEFF]*[=+@\-\t\r\n]/ });
}
export function templateCsv(withSample = false) {
  return csv([columns, ...(withSample ? sample.map((r) => columns.map((key) => r[key])) : [])]);
}
export function exportCsv(analysis: Analysis, redact = false) {
  const keys = [
    "status",
    "oldContribution",
    "newContribution",
    "oldMarginPct",
    "newMarginPct",
    "perUnitChange",
    "monthlyChange",
    "annualChange",
    "targetPrice",
  ] as const;
  return csv([
    [redact ? "record" : "sku", ...keys],
    ...analysis.results.map((r) => [redact ? r.record : r.sku, ...keys.map((key) => r[key])]),
  ]);
}
export function errorCsv(analysis: Analysis, redact = false) {
  return csv([
    ["record", "sku", "reason"],
    ...analysis.problems.map((p) => [p.row, redact ? "" : p.sku, p.reason]),
  ]);
}
