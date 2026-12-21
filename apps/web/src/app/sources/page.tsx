import { DATASET } from "@/lib/fee-engine";
import { canonical, repo } from "@/lib/site";
import ChannelMark from "@/components/ChannelMark";
import { ArrowUpRight, ChevronDown } from "lucide-react";
export const metadata = { ...canonical("/sources"), title: "Fee sources and assumptions | OpenFeeLedger" };
export default function Sources() {
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Fee sources &amp; assumptions</h1>
          <p>US schedule snapshot · {DATASET.datasetVersion} · One unit per order</p>
        </div>
        <a className="btn" href={repo + "/issues/new?template=fee-change-report.md"}>
          Report a change <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="sourceList">
        {DATASET.marketplaces.map((m) => (
          <article className="panel" key={m.slug}>
            <div className="between">
              <h2>
                <ChannelMark id={m.slug} />
                {m.name}
              </h2>
              <a className="textLink" target="_blank" rel="noreferrer" href={m.sourceUrl}>
                {m.verifiedAt}
                <ArrowUpRight size={15} />
              </a>
            </div>
            <p>
              {m.accountFeeNote} {m.paymentProcessingNote}
            </p>
            <p>{m.fulfillmentFeeNote}</p>
            {m.plans && (
              <p>
                {Object.values(m.plans)
                  .map(
                    (p) =>
                      p.label +
                      " " +
                      p.cardPct +
                      "% + $" +
                      p.cardFlat.toFixed(2) +
                      " or " +
                      p.thirdPartyPct +
                      "% plus gateway fee",
                  )
                  .join(" · ")}
              </p>
            )}
            {m.smallOrderFee && (
              <p>
                Order fee of ${m.smallOrderFee.amount.toFixed(2)} through ${m.smallOrderFee.upTo} and $
                {m.perOrderFee?.toFixed(2)} above.
              </p>
            )}
            {m.offsiteAds && (
              <p>
                ${m.listingFee?.toFixed(2)} listing fee. Offsite Ads at {m.offsiteAds.under10kPct}% or{" "}
                {m.offsiteAds.over10kPct}% when attributed, capped at ${m.offsiteAds.capUsd}.
              </p>
            )}
            <details>
              <summary>
                {m.categories.length} category rules
                <ChevronDown size={16} />
              </summary>
              {m.categories.map((c) => (
                <div className="rule" key={c.slug}>
                  <strong>{c.label}</strong>
                  <p>
                    {c.tiers
                      ? c.tiers
                          .map(
                            (t) =>
                              t.pct + "% " + (t.upTo === null ? "above last threshold" : "up to $" + t.upTo),
                          )
                          .join(" · ") +
                        " (" +
                        c.tierMode +
                        ")"
                      : c.referralPct + "%"}
                    {c.minFee ? " · $" + c.minFee.toFixed(2) + " minimum" : ""}
                  </p>
                  {c.note && <p>{c.note}</p>}
                </div>
              ))}
              {m.highValuePromotion && (
                <p>
                  Eligible categories only · {m.highValuePromotion.start} to {m.highValuePromotion.end} GMT-8
                  · 2.9% above the confirmed threshold.
                </p>
              )}
            </details>
          </article>
        ))}
      </div>
      <div className="panel method">
        <h2>How to read your comparison</h2>
        <div className="methodBody">
          <p>
            We round each modeled charge to the nearest cent, half up. Revenue includes buyer-paid shipping
            and excludes buyer tax. Tax affects the eBay fee base, Etsy processing and Shopify card or gateway
            charges. No automatic discounts, tax estimates, storage costs, returns or shipping exceptions are
            included.
          </p>
          <p>
            Contribution is revenue less the listed fees, product cost, fulfillment and ads. A missing cost
            keeps contribution and margin unknown. Use 0 only for a confirmed zero. Monthly plans are excluded
            unless you enter Shopify monthly volume. Shopify is a direct store and acquisition costs may
            differ.
          </p>
          <p>
            Category matches are simplified. A general fallback is labeled approximate. Some categories
            require seller approval or may be ineligible. Check marketplace terms and promotional rates before
            listing. Use these estimates for planning. Confirm actual charges against your statement.
          </p>
          <a className="textLink" href={repo + "/tree/main/data"}>
            View data and history <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </>
  );
}
