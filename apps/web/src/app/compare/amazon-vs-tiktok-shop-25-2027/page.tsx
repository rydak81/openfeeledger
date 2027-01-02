import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { canonical, origin } from "@/lib/site";
import { usd, pct } from "@/lib/format";
import { DATASET } from "@/lib/fee-engine";
import {
  AMAZON,
  CALCULATOR_HREF,
  COMPARE_PATH,
  COMPARE_PRICE,
  TIKTOK,
  categoryFor,
  quote,
} from "@/lib/amazon-tiktok-2027";

const title = "Amazon vs TikTok Shop fees on a $25 item (2027)";
const description =
  "Compare Amazon US and TikTok Shop US seller fees on a $25 kitchen item using the verified OpenFeeLedger dataset. Unknown fulfillment costs stay unpublished.";

export const metadata = {
  ...canonical(COMPARE_PATH),
  title: title + " | OpenFeeLedger",
  description,
};

function money(value: number | null | undefined) {
  return value == null ? "n/a" : usd(value);
}

function unpublishedFee(value: number | null) {
  return value == null ? "n/a" : usd(value);
}

export default function AmazonTikTok2027Page() {
  const amazon = quote("amazon");
  const tiktok = quote("tiktok-shop");
  const amazonCategory = categoryFor("amazon");
  const tiktokCategory = categoryFor("tiktok-shop");
  const pageUrl = origin ? new URL(COMPARE_PATH, origin).href : COMPARE_PATH;
  const latestVerified = AMAZON.verifiedAt > TIKTOK.verifiedAt ? AMAZON.verifiedAt : TIKTOK.verifiedAt;
  const faq = [
    {
      question: "How much do Amazon US and TikTok Shop US charge on a $25 kitchen item?",
      answer:
        "On a $25 kitchen item with no buyer shipping, Amazon US marketplace fees are " +
        money(amazon.totalMarketplaceFees) +
        " and net proceeds before unpublished costs are " +
        money(amazon.netAfterMarketplaceFees) +
        ". TikTok Shop US marketplace fees are " +
        money(tiktok.totalMarketplaceFees) +
        " and net proceeds before unpublished costs are " +
        money(tiktok.netAfterMarketplaceFees) +
        ".",
    },
    {
      question: "Which kitchen categories does this comparison use?",
      answer:
        "The dataset has a kitchen category on both marketplaces. Amazon US uses Kitchen at " +
        amazonCategory.referralPct +
        "% with a " +
        usd(amazonCategory.minFee) +
        " minimum. TikTok Shop US uses Kitchenware at " +
        tiktokCategory.referralPct +
        "%.",
    },
    {
      question: "Are payment processing and fulfillment included?",
      answer:
        "Amazon US and TikTok Shop US bundle payment processing into the referral or commission fee, so no separate processing amount is published. Per-order fees are unpublished and shown as n/a. Seller fulfillment cost is unknown and is not treated as zero.",
    },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: title,
        description,
        url: pageUrl,
        dateModified: latestVerified,
        about: "Amazon US and TikTok Shop US seller fees on a $25 kitchen item",
      },
      {
        "@type": "FAQPage",
        url: pageUrl,
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };

  const rows = [
    {
      label: "Amazon US",
      schedule: AMAZON,
      category: amazonCategory,
      quote: amazon,
      feeLabel: "Referral fee",
    },
    {
      label: "TikTok Shop US",
      schedule: TIKTOK,
      category: tiktokCategory,
      quote: tiktok,
      feeLabel: "Commission",
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="pageTitle">
        <div>
          <h1>{title}</h1>
          <p>
            Kitchen is a shared category in the dataset: Amazon US Kitchen and TikTok Shop US Kitchenware.
            Amazon US checked {AMAZON.verifiedAt}. TikTok Shop US checked {TIKTOK.verifiedAt}.
          </p>
        </div>
        <Link className="btn" href={CALCULATOR_HREF}>
          Open calculator <ArrowUpRight size={16} />
        </Link>
      </div>

      <article className="panel compareCite">
        <h2>Short answer</h2>
        <p>{faq[0].answer}</p>
        <p>
          These totals are marketplace fees only. Product cost, fulfillment, ads, and the Amazon Professional
          subscription are excluded, so the figures are not profit.
        </p>
      </article>

      <section className="panel compareBlock">
        <h2>$25 kitchen fee comparison</h2>
        <p>
          Each row uses a {usd(COMPARE_PRICE)} item price, {usd(0)} buyer shipping, seller fulfillment, and no
          ads. Unpublished fee fields stay n/a.
        </p>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Marketplace</th>
                <th>Category</th>
                <th>Referral / commission</th>
                <th>Per-order or fixed fee</th>
                <th>Payment processing</th>
                <th>Total fees</th>
                <th>Net proceeds</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>{row.category.label}</td>
                  <td>
                    {money(row.quote.referralFee)}
                    <small>
                      {" "}
                      · {row.category.referralPct}% {row.feeLabel.toLowerCase()}
                      {row.category.minFee != null ? " · " + usd(row.category.minFee) + " minimum" : ""}
                    </small>
                  </td>
                  <td>{unpublishedFee(row.schedule.perOrderFee)}</td>
                  <td>
                    {row.schedule.paymentProcessingPct == null && row.schedule.paymentProcessingFlat == null
                      ? "Bundled"
                      : money(row.quote.paymentProcessingFee)}
                  </td>
                  <td>{money(row.quote.totalMarketplaceFees)}</td>
                  <td>{money(row.quote.netAfterMarketplaceFees)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>Methodology and assumptions</h2>
        <ul>
          <li>Item price is exactly {usd(COMPARE_PRICE)}. Buyer shipping is {usd(0)}.</li>
          <li>
            Fees are calculated by the OpenFeeLedger fee engine from dataset version {DATASET.datasetVersion}.
            Amazon US was verified {AMAZON.verifiedAt}. TikTok Shop US was verified {TIKTOK.verifiedAt}.
          </li>
          <li>
            The comparison uses the kitchen comparable category because both marketplaces publish a matching
            kitchen schedule.
          </li>
          <li>Seller-fulfilled shipping is assumed. No advertising spend is included.</li>
          <li>
            Amazon Professional subscription (
            {AMAZON.accountFeeMonthly == null ? "unknown" : usd(AMAZON.accountFeeMonthly)}/month) is excluded
            from the per-item totals.
          </li>
          <li>
            Payment processing is bundled into the Amazon referral fee and the TikTok Shop commission. A
            separate processing charge is not published, so it is not shown as $0.
          </li>
          <li>Per-order fees are unpublished for both marketplaces and stay n/a.</li>
          <li>Fulfillment, product cost, storage, returns, and taxes are unknown and excluded.</li>
          <li>Net proceeds means item revenue minus modeled marketplace fees. It is not profit.</li>
        </ul>
      </section>

      <section className="panel compareBlock">
        <h2>Official sources</h2>
        <p>
          <a className="textLink" href={AMAZON.sourceUrl} target="_blank" rel="noreferrer">
            Amazon US pricing <ArrowUpRight size={15} />
          </a>
        </p>
        <p>
          <a className="textLink" href={TIKTOK.sourceUrl} target="_blank" rel="noreferrer">
            TikTok Shop US fee schedule <ArrowUpRight size={15} />
          </a>
        </p>
        <p>Confirm live charges on the marketplace before you list. Fees can change after the verification dates above.</p>
      </section>

      <section className="panel compareBlock">
        <h2>FAQ</h2>
        {faq.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section className="panel compareBlock">
        <h2>Related tools</h2>
        <p>
          Recalculate this kitchen example in the{" "}
          <Link href={CALCULATOR_HREF}>calculator with a $25 kitchen item</Link>. The earlier{" "}
          <Link href="/compare/amazon-vs-tiktok-shop-25">Amazon vs TikTok $25 comparison</Link> covers the
          general category. Marketplace research lives on{" "}
          <a className="textLink" href="https://marketplacebeta.com" target="_blank" rel="noreferrer">
            MarketplaceBeta
          </a>
          . Maker costing lives on{" "}
          <a className="textLink" href="https://openmakerledger.apps.grok.bot" target="_blank" rel="noreferrer">
            OpenMakerLedger
          </a>
          .
        </p>
      </section>
    </>
  );
}
