"use client";
import { useState, useRef } from "react";
import {
  FileSpreadsheet,
  UploadCloud,
  ArrowRight,
  Download,
  LockKeyhole,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  X,
  Search,
  ArrowLeft,
  CalendarDays,
} from "lucide-react";
import { analyzeCatalog, templateCsv, exportCsv, errorCsv, maxBytes } from "@shared/fee-engine/catalog";
import { sample, analyzeRows, assumptions, type Analysis, type Projection } from "@shared/fee-engine/impact";
import { usd, pct, downloadCsv } from "@/lib/format";

const demo = analyzeRows(sample.map((values, i) => ({ values, row: i + 2 })));
const example = demo.results[0];
function formatChange(n: number | null) {
  return n !== null && n > 0 ? "+" + usd(n) : usd(n);
}
const changeColor = (n: number | null) => (n === null ? "unknown" : n < 0 ? "loss" : n > 0 ? "gain" : "");
const rowLimit = 25;
const saveTemplate = () => downloadCsv("amazon-2027-template.csv", templateCsv());
function Method() {
  return (
    <details className="panel method">
      <summary>
        File format and calculation method <ChevronDown size={18} />
      </summary>
      <div className="methodBody">
        <h3>Prepare a US catalog</h3>
        <p>
          Use our template or paste the same columns from a spreadsheet. Save as UTF-8 CSV or tab-separated
          text. Include the header row, one unique SKU per row and no totals. A blank cost is unknown. Use 0
          only when confirmed.
        </p>
        <dl>
          <div>
            <dt>sku, monthlyUnits</dt>
            <dd>Unique, case-sensitive identifier and whole units per month (0 to 1,000,000).</dd>
          </div>
          <div>
            <dt>salePrice, referralPct</dt>
            <dd>Positive item price and flat referral percentage. Enter 15 or 15% for fifteen percent.</dd>
          </div>
          <div>
            <dt>cogs, adSpend, otherCost</dt>
            <dd>
              Product, advertising and remaining fixed costs per unit, excluding referral and fulfillment.
            </dd>
          </div>
          <div>
            <dt>oldFulfillment, newFulfillment</dt>
            <dd>
              Comparable current and projected per-unit FBA fees from your own fee preview. Separate seasonal
              surcharges. No dollar signs or grouping commas.
            </dd>
          </div>
          <div>
            <dt>targetMarginPct</dt>
            <dd>Your contribution margin goal. Target plus referral must be less than 100%.</dd>
          </div>
        </dl>
        <h3>How to read the estimates</h3>
        <p>
          USD amounts up to 1,000,000 and percentages accept up to two decimal places. Contribution is price
          less referral fee rounded to cents, costs and fulfillment. Margin is contribution divided by price.
          Monthly change holds volume constant. Annual change is twelve times that amount. Calendar-year
          results may differ.
        </p>
        <p>
          Target prices round up to cover costs and the required margin, allowing for a half-cent rounding
          cushion if needed. A SKU meeting target keeps its current price. Status uses unrounded margins.
          Duplicate SKUs and invalid records are excluded from totals.
        </p>
        {assumptions.map((a) => (
          <p key={a}>{a}</p>
        ))}
      </div>
    </details>
  );
}
function SkuRow({ r }: { r: Projection }) {
  const [open, toggle] = useState(false);
  return (
    <div className="skuGroup">
      <button className="skuRow" aria-expanded={open} onClick={() => toggle(!open)}>
        <span>
          <strong>{r.sku}</strong>
          <small className={r.status === "Meets target" ? "gain" : "loss"}>{r.status}</small>
        </span>
        <span>{pct(r.oldMarginPct)}</span>
        <span className={r.status === "Meets target" ? "" : "loss"}>{pct(r.newMarginPct)}</span>
        <span className={changeColor(r.perUnitChange)}>{formatChange(r.perUnitChange)}</span>
        <strong className={changeColor(r.monthlyChange)}>{formatChange(r.monthlyChange)}</strong>
        <span>{usd(r.targetPrice)}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="breakdown skuDetail">
          <dl>
            {Object.entries({
              "Item price": usd(r.salePrice),
              "Monthly units": r.monthlyUnits.toLocaleString("en-US"),
              "Product cost": usd(r.cogs),
              "Ads per unit": usd(r.adSpend),
              "Other costs": usd(r.otherCost),
              "Referral rate": pct(r.referralPct),
              Fulfillment: usd(r.oldFulfillment) + " → " + usd(r.newFulfillment),
              Contribution: usd(r.oldContribution) + " → " + usd(r.newContribution),
              Margin: pct(r.oldMarginPct) + " → " + pct(r.newMarginPct),
              "Per-unit change": formatChange(r.perUnitChange),
              "Margin target": pct(r.targetMarginPct),
              "Annualized change": formatChange(r.annualChange),
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
function Results({ a, name, reset }: { a: Analysis; name: string; reset: () => void }) {
  const [redact, setRedact] = useState(false);
  const [filter, setFilter] = useState("All SKUs");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const { summary: s, problems } = a;
  const results = a.results.filter(
    (r) =>
      (filter === "All SKUs" ||
        filter === r.status ||
        (filter === "All below target" && r.status !== "Meets target")) &&
      r.sku.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="between reportHead">
        <div>
          <h2>
            <FileSpreadsheet /> {name}
          </h2>
          <p className="hint">
            {s.complete} included · {s.excluded} excluded · constant volume
          </p>
        </div>
        <div className="inlineControls reportActions">
          <label className="check">
            <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
            Hide SKUs in exports
          </label>
          <button className="btn" onClick={reset}>
            <X size={16} /> Clear
          </button>
          <button
            className="btn primary"
            disabled={!s.complete}
            onClick={() => downloadCsv("amazon-2027-results.csv", exportCsv(a, redact))}
          >
            <Download size={16} /> Export all results
          </button>
        </div>
      </div>
      {problems.length > 0 && (
        <div role="alert" className="error problems">
          <h3>
            {problems.length} excluded {problems.length === 1 ? "record" : "records"}
          </h3>
          <p>
            Fix your source data and upload again. Record numbers include the header and skip empty lines.
          </p>
          {problems.slice(0, 5).map((p) => (
            <p key={p.row}>
              #{p.row} · {p.sku || "Missing SKU"} — {p.reason}
            </p>
          ))}
          <button
            className="linkBtn"
            onClick={() => downloadCsv("excluded-records.csv", errorCsv(a, redact))}
          >
            <Download size={16} /> Download all issues
          </button>
        </div>
      )}
      {s.complete > 0 && (
        <section className="panel resultPanel">
          <div className="stats impactStats" aria-live="polite">
            {[
              ["Monthly change", formatChange(s.monthlyChange), changeColor(s.monthlyChange)],
              ["Annualized change", formatChange(s.annualChange), changeColor(s.annualChange)],
              ["Monthly losses only", usd(s.monthlyLoss), ""],
              ["Below target", s.below + " of " + s.complete, ""],
            ].map(([label, value, color]) => (
              <div key={label}>
                <span>{label}</span>
                <strong className={color}>{value}</strong>
              </div>
            ))}
          </div>
          <div className="between filters">
            <div>
              <h2>SKU breakdown</h2>
              <p className="hint">{s.newlyBelow} newly below target · largest monthly losses first</p>
            </div>
            <div className="inlineControls">
              <label className="field">
                <Search size={16} />
                <input
                  value={search}
                  type="search"
                  placeholder="Search SKU"
                  aria-label="Search SKU"
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setOffset(0);
                  }}
                />
              </label>
              <select
                aria-label="Filter SKUs"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setOffset(0);
                }}
              >
                {["All SKUs", "All below target", "Newly below", "Meets target"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="skuRow columnLabels">
            <span>SKU</span>
            <span>Old margin</span>
            <span>New margin</span>
            <span>Per unit Δ</span>
            <span>Monthly Δ</span>
            <span>Target price</span>
            <span />
          </div>
          {results.slice(offset, offset + rowLimit).map((r) => (
            <SkuRow r={r} key={r.sku} />
          ))}
          {!results.length && <p className="p-5">No matching SKUs.</p>}
          <div className="between paging">
            <p className="hint">
              {results.length ? offset + 1 : 0}–{Math.min(offset + rowLimit, results.length)} of{" "}
              {results.length} · Open a row for costs
            </p>
            {results.length > rowLimit && (
              <div className="inlineControls">
                <button className="btn small" disabled={!offset} onClick={() => setOffset(offset - rowLimit)}>
                  <ArrowLeft size={15} /> Previous
                </button>
                <button
                  className="btn small"
                  disabled={offset + rowLimit >= results.length}
                  onClick={() => setOffset(offset + rowLimit)}
                >
                  Next <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        </section>
      )}
      <p className="hint mt-4">
        Estimates assume one unit per order and flat referral fees. Recheck fee tiers before changing prices.{" "}
        {redact
          ? "Exports replace SKU identifiers with record references. Financial amounts remain visible."
          : "Downloads include SKU identifiers."}
      </p>
    </>
  );
}
export default function Analyzer() {
  const picker = useRef<HTMLInputElement>(null);
  const [result, show] = useState<{ name: string; a: Analysis } | null>(null);
  const [paste, setPaste] = useState("");
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  function load(name: string, text: string) {
    try {
      show({ name, a: analyzeCatalog(text) });
      setPaste("");
      fail("");
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not read this catalog.");
    }
  }
  async function upload(file?: File) {
    if (!file || busy) return;
    fail("");
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) return fail("Save your spreadsheet as CSV or TSV first.");
    if (file.size > maxBytes) return fail("Maximum file size is 2 MB. Split your file and try again.");
    setBusy(true);
    try {
      load(file.name, await file.text());
    } catch {
      fail("Unable to read that file.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="analyzer">
      {result ? (
        <Results
          {...result}
          reset={() => {
            show(null);
            fail("");
            setPaste("");
          }}
        />
      ) : (
        <div className="uploadGrid">
          <section className="panel uploadPanel">
            <div className="between">
              <h2>Upload your catalog</h2>
              <button className="linkBtn" onClick={saveTemplate}>
                <Download size={16} />
                CSV template
              </button>
            </div>
            <div
              className={"dropzone " + (dragging ? "over" : "")}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (e.dataTransfer.files.length !== 1) fail("Drop one file at a time.");
                else upload(e.dataTransfer.files[0]);
              }}
            >
              <div className="dropIcon">
                <UploadCloud size={27} />
              </div>
              <h3>Drop your CSV or TSV here</h3>
              <p className="hint">Up to 5,000 SKUs · 2 MB maximum</p>
              <input
                ref={picker}
                type="file"
                aria-label="Upload SKU file"
                className="hidden"
                accept=".csv,.tsv,.txt"
                onChange={(e) => {
                  upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button className="btn primary" disabled={busy} onClick={() => picker.current?.click()}>
                {busy ? "Reading file…" : "Choose file"}
              </button>
            </div>
            {error && (
              <div className="error" role="alert">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
            <details className="paste">
              <summary>
                Paste spreadsheet rows <ChevronDown size={16} />
              </summary>
              <textarea
                aria-label="Paste SKU data with headers"
                spellCheck={false}
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder={templateCsv()}
                rows={5}
              />
              <button disabled={busy} className="btn" onClick={() => load("Pasted catalog", paste)}>
                Analyze pasted rows
              </button>
            </details>
            <p className="privacy">
              <LockKeyhole size={15} /> Processed in this browser. Your catalog stays on this device.
            </p>
          </section>
          <aside className="example">
            <div className="exampleDate">
              <CalendarDays size={16} /> January 15, 2027
            </div>
            <h2>What changes for your SKUs?</h2>
            <p>
              Use comparable old and new fulfillment fees from your Amazon fee preview. Amazon reports a $0.19
              average increase. Individual fees can rise or fall.
            </p>
            <div className="exampleData">
              <div className="between">
                <strong>Example · {example.sku}</strong>
                <span>{example.monthlyUnits} units / month</span>
              </div>
              <div className="exampleNumbers">
                <div>
                  <small>Old margin</small>
                  {pct(example.oldMarginPct)}
                </div>
                <ArrowRight size={17} />
                <div>
                  <small>New margin</small>
                  {pct(example.newMarginPct)}
                </div>
                <div>
                  <small>Monthly Δ</small>
                  {usd(example.monthlyChange)}
                </div>
              </div>
            </div>
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                setPaste("");
                show({ name: "Sample catalog · invented SKUs", a: demo });
              }}
            >
              Try sample catalog <ChevronRight size={16} />
            </button>
            <button
              className="lightLink"
              onClick={() => downloadCsv("sample-amazon-2027.csv", templateCsv(true))}
            >
              Download sample CSV
            </button>
          </aside>
        </div>
      )}
      <Method />
    </div>
  );
}
