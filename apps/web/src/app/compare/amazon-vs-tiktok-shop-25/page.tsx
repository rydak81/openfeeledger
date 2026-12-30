import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { canonical, origin } from "@/lib/site";
import { usd, pct } from "@/lib/format";
import {
  AMAZON,
  COMPARE_PATH,
  COMPARE_PRICE,
  TIKTOK,
  quote,
  sharedCategoryKeys,
  type Quote,
} from "@/lib/amazon-tiktok-compare";

const title = "Amazon US vs TikTok Shop US Seller Fees on a $25 Item (2026)";
const description =
  "Compare Amazon US and TikTok Shop US seller fees on a $25 item using the verified OpenFeeLedger 2026 dataset. Unknown fulfillment costs stay unmodeled.";

export const metadata = {
  ...canonical(COMPARE_PATH),
  title: title + " | OpenFeeLedger",
  description,
};

function displayMoney(value: number | null | undefined) {
  return value == null ? "—" : usd(value);
}

function displayRate(value: number | null | undefined) {
  return value == null ? "—" : pct(value);
}

function QuoteCells({ row }: { row: Quote }) {
  if (!row) {
    return (
      <>
        <td>Not modeled</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
        <td>—</td>
      </>
    );
  }
  return (
    <>
      <td>{row.categoryLabel}</td>
      <td>{displayMoney(row.referralFee)}</td>
      <td>{displayMoney(row.totalMarketplaceFees)}</td>
      <td>{displayRate(row.effectiveFeeRatePct)}</td>
      <td>{displayMoney(row.netAfterMarketplaceFees)}</td>
    </>
  );
}

export default function CompareAmazonTikTokPage() {
  const amazonGeneral = quote("amazon", "general")!;
  const tiktokGeneral = quote("tiktok-shop", "general")!;
  const shared = sharedCategoryKeys();
  const pageUrl = origin ? new URL(COMPARE_PATH, origin).href : COMPARE_PATH;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: pageUrl,
    dateModified: AMAZON.verifiedAt > TIKTOK.verifiedAt ? AMAZON.verifiedAt : TIKTOK.verifiedAt,
    about: [
      {
        "@type": "Thing",
        name: "Amazon US seller fees",
        url: AMAZON.sourceUrl,
      },
      {
        "@type": "Thing",
        name: "TikTok Shop US seller fees",
        url: TIKTOK.sourceUrl,
      },
    ],
    mainEntity: {
      "@type": "ItemList",
      name: "Amazon US vs TikTok Shop US fees on a $25 item",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Amazon US general category",
          description:
            "Total marketplace fees " +
            displayMoney(amazonGeneral.totalMarketplaceFees) +
            ", effective rate " +
            displayRate(amazonGeneral.effectiveFeeRatePct) +
            ", net proceeds before COGS " +
            displayMoney(amazonGeneral.netAfterMarketplaceFees) +
            ". Verified " +
            AMAZON.verifiedAt +
            ".",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "TikTok Shop US general category",
          description:
            "Total marketplace fees " +
            displayMoney(tiktokGeneral.totalMarketplaceFees) +
            ", effective rate " +
            displayRate(tiktokGeneral.effectiveFeeRatePct) +
            ", net proceeds before COGS " +
            displayMoney(tiktokGeneral.netAfterMarketplaceFees) +
            ". Verified " +
            TIKTOK.verifiedAt +
            ".",
        },
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="pageTitle">
        <div>
          <h1>{title}</h1>
          <p>
            Figures are calculated from the verified 2026 fee dataset. Amazon US checked {AMAZON.verifiedAt}.
            TikTok Shop US checked {TIKTOK.verifiedAt}.
          </p>
        </div>
        <Link className="btn" href="/">
          Open calculator <ArrowUpRight size={16} />
        </Link>
      </div>

      <article className="panel compareCite">
        <h2>Executive summary</h2>
        <p>
          On a {usd(COMPARE_PRICE)} item in the general category, with no buyer shipping, Amazon US charges{" "}
          {displayMoney(amazonGeneral.totalMarketplaceFees)} in marketplace fees (
          {displayRate(amazonGeneral.effectiveFeeRatePct)} effective rate) and leaves{" "}
          {displayMoney(amazonGeneral.netAfterMarketplaceFees)} before COGS. TikTok Shop US charges{" "}
          {displayMoney(tiktokGeneral.totalMarketplaceFees)} (
          {displayRate(tiktokGeneral.effectiveFeeRatePct)} effective rate) and leaves{" "}
          {displayMoney(tiktokGeneral.netAfterMarketplaceFees)} before COGS. Amazon US was verified{" "}
          {AMAZON.verifiedAt}. TikTok Shop US was verified {TIKTOK.verifiedAt}. Fulfillment, storage, COGS,
          and ads are excluded because those costs are unknown unless a seller supplies them.
        </p>
      </article>

      <section className="panel compareBlock">
        <h2>Shared category comparison</h2>
        <p>
          Each row uses a {usd(COMPARE_PRICE)} item price and the matching category in the dataset. Totals
          include modeled referral or commission charges only. Payment processing is bundled into those
          marketplace fees for both channels.
        </p>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Comparable category</th>
                <th>Amazon category</th>
                <th>Amazon referral</th>
                <th>Amazon total fees</th>
                <th>Amazon rate</th>
                <th>Amazon net before COGS</th>
                <th>TikTok category</th>
                <th>TikTok commission</th>
                <th>TikTok total fees</th>
                <th>TikTok rate</th>
                <th>TikTok net before COGS</th>
              </tr>
            </thead>
            <tbody>
              {shared.map((key) => {
                const amazon = quote("amazon", key);
                const tiktok = quote("tiktok-shop", key);
                return (
                  <tr key={key}>
                    <td>{amazon?.categoryLabel ?? tiktok?.categoryLabel ?? key}</td>
                    <QuoteCells row={amazon} />
                    <QuoteCells row={tiktok} />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>Amazon US category fees</h2>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Category</th>
                <th>Referral fee</th>
                <th>Total marketplace fees</th>
                <th>Effective rate</th>
                <th>Net before COGS</th>
                <th>Fulfillment</th>
              </tr>
            </thead>
            <tbody>
              {AMAZON.categories.map((category) => {
                const row = quote("amazon", category.slug)!;
                return (
                  <tr key={category.slug}>
                    <td>{category.label}</td>
                    <td>{displayMoney(row.referralFee)}</td>
                    <td>{displayMoney(row.totalMarketplaceFees)}</td>
                    <td>{displayRate(row.effectiveFeeRatePct)}</td>
                    <td>{displayMoney(row.netAfterMarketplaceFees)}</td>
                    <td>Not modeled</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>TikTok Shop US category fees</h2>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Category</th>
                <th>Commission</th>
                <th>Total marketplace fees</th>
                <th>Effective rate</th>
                <th>Net before COGS</th>
                <th>Fulfillment</th>
              </tr>
            </thead>
            <tbody>
              {TIKTOK.categories.map((category) => {
                const row = quote("tiktok-shop", category.slug)!;
                return (
                  <tr key={category.slug}>
                    <td>{category.label}</td>
                    <td>{displayMoney(row.referralFee)}</td>
                    <td>{displayMoney(row.totalMarketplaceFees)}</td>
                    <td>{displayRate(row.effectiveFeeRatePct)}</td>
                    <td>{displayMoney(row.netAfterMarketplaceFees)}</td>
                    <td>Not modeled</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>Modeled fulfillment options</h2>
        <p>
          The dataset does not publish a default fulfillment charge for these programs. Unknown values stay
          null and are shown as not modeled.
        </p>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Option</th>
                <th>Program</th>
                <th>Default fulfillment fee</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Amazon FBA</td>
                <td>{AMAZON.fulfillmentProgram ?? "—"}</td>
                <td>{AMAZON.fulfillmentFeeDefault == null ? "—" : usd(AMAZON.fulfillmentFeeDefault)}</td>
                <td>Not modeled</td>
              </tr>
              <tr>
                <td>Amazon FBM</td>
                <td>Fulfilled by merchant</td>
                <td>—</td>
                <td>Not modeled</td>
              </tr>
              <tr>
                <td>TikTok Shop FBT</td>
                <td>{TIKTOK.fulfillmentProgram ?? "—"}</td>
                <td>{TIKTOK.fulfillmentFeeDefault == null ? "—" : usd(TIKTOK.fulfillmentFeeDefault)}</td>
                <td>Not modeled</td>
              </tr>
              <tr>
                <td>TikTok Shop merchant shipping</td>
                <td>Seller fulfilled</td>
                <td>—</td>
                <td>Not modeled</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>Methodology and assumptions</h2>
        <ul>
          <li>Item price is exactly {usd(COMPARE_PRICE)}. Buyer shipping is {usd(0)}.</li>
          <li>Marketplace fees are computed by the OpenFeeLedger fee engine from the verified dataset.</li>
          <li>
            Net proceeds before COGS means item revenue minus modeled marketplace fees. It is not profit.
          </li>
          <li>COGS, inbound shipping, fulfillment, storage, ads, returns, and taxes are excluded.</li>
          <li>
            Amazon Professional subscription ({AMAZON.accountFeeMonthly == null ? "unknown" : usd(AMAZON.accountFeeMonthly)}
            /month) is listed in the dataset and excluded from the per-item totals.
          </li>
          <li>Unknown or unmodeled fee fields stay null and display as Not modeled or —.</li>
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
        <p>
          Confirm live charges on the marketplace before you list. Fees change after the verification dates
          above.
        </p>
      </section>

      <section className="panel compareBlock">
        <h2>Related tools</h2>
        <p>
          Recalculate another price in the <Link href="/">interactive calculator</Link>. Jewelry fees are on
          the <Link href="/guides/jewelry-seller-fees-2026">jewelry seller fee guide</Link>, and the{" "}
          <Link href="/compare/ebay-vs-etsy-40">eBay vs Etsy $40 comparison</Link>. Marketplace research
          lives on{" "}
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
