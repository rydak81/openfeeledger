import Link from "next/link";
import { canonical } from "@/lib/site";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import changelog from "@/lib/changelog.json";

export const metadata = {
  ...canonical("/changelog"),
  title: "Fee changelog | OpenFeeLedger",
  description:
    "Dated verification notes for OpenFeeLedger marketplace fee tables, with official source links.",
};

export default function ChangelogPage() {
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Fee changelog</h1>
          <p>Nightly verification notes. Newest entries first. Unknown costs stay unknown.</p>
        </div>
        <a className="btn" href="https://github.com/rydak81/openfeeledger/blob/main/data/changelog.json">
          Changelog data <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="changelogList">
        {changelog.entries.map((entry) => (
          <article className="panel" key={entry.id}>
            <div className="between">
              <div>
                <p className="changelogMeta">
                  {entry.date} · {entry.marketplaceName}
                </p>
                <h2>{entry.title}</h2>
              </div>
              <span className="changelogStatus">
                {entry.status === "verified-unchanged" ? "Verified unchanged" : "Updated"}
              </span>
            </div>
            <p>{entry.summary}</p>
            {entry.changes.length > 0 ? (
              <ul>
                {entry.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            ) : (
              <p className="legal">No modeled 2026 rate changed in this verification.</p>
            )}
            <details>
              <summary>
                What was checked
                <ChevronDown size={16} />
              </summary>
              <ul>
                {entry.findings.map((finding) => (
                  <li key={finding}>{finding}</li>
                ))}
              </ul>
            </details>
            <div className="changelogSources">
              {entry.sources.map((source) => (
                <a key={source.url} className="textLink" href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                  <ArrowUpRight size={15} />
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
      <div className="panel method">
        <h2>Related tools</h2>
        <div className="methodBody">
          <p>
            Jewelry fee examples are on the{" "}
            <Link className="textLink" href="/guides/jewelry-seller-fees-2026">
              jewelry seller fee guide
            </Link>
            . Marketplace research and fee context live on{" "}
            <a className="textLink" href="https://marketplacebeta.com" target="_blank" rel="noreferrer">
              MarketplaceBeta
            </a>
            . Maker costing and pricing live on{" "}
            <a className="textLink" href="https://openmakerledger.apps.grok.bot" target="_blank" rel="noreferrer">
              OpenMakerLedger
            </a>{" "}
            and in the{" "}
            <a className="textLink" href="https://github.com/rydak81/openmakerledger" target="_blank" rel="noreferrer">
              OpenMakerLedger repository
            </a>
            .
          </p>
          <p>
            Confirm live charges on the marketplace before you list. This changelog records verification
            dates and sourced notes. It is not tax, legal, or accounting advice.
          </p>
        </div>
      </div>
    </>
  );
}
