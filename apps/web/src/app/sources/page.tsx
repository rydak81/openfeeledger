import { DATASET } from "@/lib/fee-engine";
import { usd } from "@/lib/format";
import type { MarketplaceSchedule } from "@shared/fee-engine/engine";
import { canonical, repo } from "@/lib/site";
import ChannelMark from "@/components/ChannelMark";
import { ArrowUpRight, ChevronDown } from "lucide-react";
export const metadata = { ...canonical("/sources"), title: "Fee sources and assumptions | OpenFeeLedger" };
function Schedule({ m }: { m: MarketplaceSchedule }) {
  const base = m.categories.find((c) => c.comparableKey === "general")!;
  return (
    <>
      <dl className="sourceTerms">
        {m.plans ? (
          Object.values(m.plans).map((plan) => (
            <div key={plan.label}>
              <dt>
                {plan.label} · ${plan.monthlyUsd}/mo
              </dt>
              <dd>
                {plan.cardPct}% + {usd(plan.cardFlat)}
              </dd>
            </div>
          ))
        ) : (
          <>
            <div>
              <dt>{m.feeName}</dt>
              <dd>
                {base.tiers
                  ? base.tiers[0].pct + "% through " + usd(base.tiers[0].upTo)
                  : base.referralPct + "%"}
                {base.minFee ? " · " + usd(base.minFee) + " minimum" : ""}
              </dd>
            </div>
            <div>
              <dt>Monthly plan</dt>
              <dd>{m.accountFeeMonthly ? usd(m.accountFeeMonthly) + " Professional" : "None required"}</dd>
            </div>
            {m.smallOrderFee && (
              <div>
                <dt>Order fee</dt>
                <dd>
                  {usd(m.smallOrderFee.amount)} through ${m.smallOrderFee.upTo}, then {usd(m.perOrderFee)}
                </dd>
              </div>
            )}
            {m.listingFee !== null && (
              <div>
                <dt>Listing</dt>
                <dd>{usd(m.listingFee)}</dd>
              </div>
            )}
            <div>
              <dt>Processing</dt>
              <dd>
                {m.paymentProcessingPct !== null
                  ? m.paymentProcessingPct + "% + " + usd(m.paymentProcessingFlat)
                  : "Included"}
              </dd>
            </div>
          </>
        )}
      </dl>
      <p className="legal">
        {m.plans
          ? "US online card rates. An external gateway has its own fee plus a plan surcharge."
          : "Rates shown for " + base.label + "."}{" "}
        {m.fulfillmentProgram
          ? m.fulfillmentProgram + " costs vary by item."
          : "Enter fulfillment costs separately."}
      </p>
    </>
  );
}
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
              <a
                className="textLink"
                target="_blank"
                rel="noreferrer"
                href={m.sourceUrl}
                aria-label={m.name + " fee source checked " + m.verifiedAt}
              >
                {m.verifiedAt}
                <ArrowUpRight size={15} />
              </a>
            </div>
            <Schedule m={m} />
            <details>
              <summary>
                {m.plans ? "Plan and gateway details" : m.categories.length + " category rules"}
                <ChevronDown size={16} />
              </summary>
              {m.plans &&
                Object.values(m.plans).map((plan) => (
                  <div className="rule" key={plan.label}>
                    <strong>{plan.label}</strong>
                    <p>
                      ${plan.annualMonthlyUsd}/month billed annually · {plan.thirdPartyPct}% surcharge for a
                      third-party processor.
                    </p>
                  </div>
                ))}
              {m.offsiteAds && (
                <p>
                  Offsite Ads cost {m.offsiteAds.under10kPct}% or {m.offsiteAds.over10kPct}% on an attributed
                  sale, capped at {usd(m.offsiteAds.capUsd)} per order.
                </p>
              )}
              {m.slug === "amazon" && <p>{m.accountFeeNote}</p>}
              {m.categories.map((c) => (
                <div className="rule" key={c.slug}>
                  <strong>{c.label}</strong>
                  <p>
                    {c.tiers
                      ? c.tiers
                          .map(
                            (t) =>
                              t.pct +
                              "% " +
                              (t.upTo === null
                                ? c.tierMode === "whole"
                                  ? "above the last threshold"
                                  : "on the remaining amount"
                                : "up to $" + t.upTo),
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
