import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { canonical, origin } from "@/lib/site";
import { usd, pct } from "@/lib/format";
import {
  COMPARE_PATH,
  COMPARE_PRICE,
  EBAY,
  ETSY,
  SHARED_KEYS,
  categoryLabel,
  quote,
} from "@/lib/ebay-etsy-compare";

const title = "eBay US vs Etsy US Seller Fees on a $40 Item (2026)";
const description =
  "Compare eBay US and Etsy US seller fees on a $40 item using the verified OpenFeeLedger 2026 dataset. Unknown fulfillment costs stay unpublished.";

export const metadata = {
  ...canonical(COMPARE_PATH),
  title: title + " | OpenFeeLedger",
  description,
};

function money(value: number | null | undefined) {
  return value == null ? "Not published" : usd(value);
}

export default function CompareEbayEtsyPage() {
  const ebayGeneral = quote("ebay", "general");
  const etsyGeneral = quote("etsy", "general");
  const pageUrl = origin ? new URL(COMPARE_PATH, origin).href : COMPARE_PATH;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: pageUrl,
    dateModified: EBAY.verifiedAt > ETSY.verifiedAt ? EBAY.verifiedAt : ETSY.verifiedAt,
    about: [
      { "@type": "Thing", name: "eBay US seller fees", url: EBAY.sourceUrl },
      { "@type": "Thing", name: "Etsy US seller fees", url: ETSY.sourceUrl },
    ],
    mainEntity: {
      "@type": "ItemList",
      name: "eBay US vs Etsy US fees on a $40 item",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "eBay US general category",
          description:
            "Total marketplace fees " +
            money(ebayGeneral.totalMarketplaceFees) +
            ", effective rate " +
            pct(ebayGeneral.effectiveFeeRatePct) +
            ", net after fees " +
            money(ebayGeneral.netAfterMarketplaceFees) +
            ". Verified " +
            EBAY.verifiedAt +
            ".",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Etsy US general category",
          description:
            "Total marketplace fees " +
            money(etsyGeneral.totalMarketplaceFees) +
            ", effective rate " +
            pct(etsyGeneral.effectiveFeeRatePct) +
            ", net after fees " +
            money(etsyGeneral.netAfterMarketplaceFees) +
            ". Verified " +
            ETSY.verifiedAt +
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
            Figures are calculated from the verified 2026 fee dataset. eBay US checked {EBAY.verifiedAt}. Etsy
            US checked {ETSY.verifiedAt}.
          </p>
        </div>
        <Link className="btn" href="/">
          Open calculator <ArrowUpRight size={16} />
        </Link>
      </div>

      <article className="panel compareCite">
        <h2>Executive summary</h2>
        <p>
          On a {usd(COMPARE_PRICE)} item in the general category, with no buyer shipping and no sales tax,
          eBay US charges {money(ebayGeneral.totalMarketplaceFees)} in marketplace fees (
          {pct(ebayGeneral.effectiveFeeRatePct)} effective rate) and leaves{" "}
          {money(ebayGeneral.netAfterMarketplaceFees)} after those fees. Etsy US charges{" "}
          {money(etsyGeneral.totalMarketplaceFees)} ({pct(etsyGeneral.effectiveFeeRatePct)} effective rate)
          and leaves {money(etsyGeneral.netAfterMarketplaceFees)} after those fees. eBay US was verified{" "}
          {EBAY.verifiedAt}. Etsy US was verified {ETSY.verifiedAt}. Product cost, fulfillment, and ads are
          not published in this comparison, so net profit stays unpublished.
        </p>
      </article>

      <section className="panel compareBlock">
        <h2>Worked example on a {usd(COMPARE_PRICE)} general item</h2>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Marketplace</th>
                <th>Category</th>
                <th>Referral or transaction fee</th>
                <th>Per-order fee</th>
                <th>Listing fee</th>
                <th>Payment processing</th>
                <th>Total fees</th>
                <th>Net after fees</th>
                <th>Net profit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>eBay US</td>
                <td>{ebayGeneral.categoryLabel}</td>
                <td>{money(ebayGeneral.referralFee)}</td>
                <td>{money(ebayGeneral.perOrderFee)}</td>
                <td>{EBAY.listingFee == null ? "Not published" : money(ebayGeneral.listingFee)}</td>
                <td>Included</td>
                <td>{money(ebayGeneral.totalMarketplaceFees)}</td>
                <td>{money(ebayGeneral.netAfterMarketplaceFees)}</td>
                <td>Not published</td>
              </tr>
              <tr>
                <td>Etsy US</td>
                <td>{etsyGeneral.categoryLabel}</td>
                <td>{money(etsyGeneral.referralFee)}</td>
                <td>{ETSY.perOrderFee == null ? "Not published" : money(etsyGeneral.perOrderFee)}</td>
                <td>{money(etsyGeneral.listingFee)}</td>
                <td>{money(etsyGeneral.paymentProcessingFee)}</td>
                <td>{money(etsyGeneral.totalMarketplaceFees)}</td>
                <td>{money(etsyGeneral.netAfterMarketplaceFees)}</td>
                <td>Not published</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          eBay US most categories are 13.6% of the sale up to $7,500, plus a $0.40 per-order fee above $10.
          Etsy US charges a 6.5% transaction fee, a $0.20 listing fee, and US payment processing of 3% +
          $0.25. Offsite Ads are excluded unless a seller marks an attributed order.
        </p>
      </section>

      <section className="panel compareBlock">
        <h2>Shared category comparison</h2>
        <p>
          Each row uses a {usd(COMPARE_PRICE)} item and a category both marketplaces publish in the dataset.
          Home and Living is published for Etsy and not as a separate eBay category, so it is left out.
        </p>
        <div className="compareTableWrap">
          <table className="compareTable">
            <thead>
              <tr>
                <th>Comparable category</th>
                <th>eBay category</th>
                <th>eBay total fees</th>
                <th>eBay net after fees</th>
                <th>Etsy category</th>
                <th>Etsy total fees</th>
                <th>Etsy net after fees</th>
              </tr>
            </thead>
            <tbody>
              {SHARED_KEYS.map((key) => {
                const ebay = quote("ebay", key);
                const etsy = quote("etsy", key);
                return (
                  <tr key={key}>
                    <td>{key}</td>
                    <td>{categoryLabel("ebay", key)}</td>
                    <td>{money(ebay.totalMarketplaceFees)}</td>
                    <td>{money(ebay.netAfterMarketplaceFees)}</td>
                    <td>{categoryLabel("etsy", key)}</td>
                    <td>{money(etsy.totalMarketplaceFees)}</td>
                    <td>{money(etsy.netAfterMarketplaceFees)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel compareBlock">
        <h2>Methodology</h2>
        <ul>
          <li>Item price is exactly {usd(COMPARE_PRICE)}. Buyer shipping is {usd(0)}. Sales tax is omitted.</li>
          <li>Fees are computed by the OpenFeeLedger fee engine from the verified dataset.</li>
          <li>Net after fees is item revenue minus modeled marketplace fees. It is not profit.</li>
          <li>Product cost, fulfillment, ads, and net profit stay Not published because those inputs are unknown.</li>
          <li>A missing listing fee or per-order fee is shown as Not published, not as $0.00.</li>
          <li>eBay US listing fees depend on the monthly zero-insertion allowance, so the default listing fee stays unpublished.</li>
        </ul>
      </section>

      <section className="panel compareBlock">
        <h2>Official sources</h2>
        <p>
          <a className="textLink" href={EBAY.sourceUrl} target="_blank" rel="noreferrer">
            eBay US selling fees <ArrowUpRight size={15} />
          </a>
        </p>
        <p>
          <a className="textLink" href={ETSY.sourceUrl} target="_blank" rel="noreferrer">
            Etsy fees and taxes <ArrowUpRight size={15} />
          </a>
        </p>
        <p>
          <a
            className="textLink"
            href="https://help.etsy.com/hc/en-us/articles/115015628847-What-are-Payment-Processing-Fees-for-Selling-on-Etsy"
            target="_blank"
            rel="noreferrer"
          >
            Etsy Payments processing fees <ArrowUpRight size={15} />
          </a>
        </p>
        <p>Confirm live charges on the marketplace before you list. Fees change after the verification dates above.</p>
      </section>

      <section className="panel compareBlock">
        <h2>Related pages</h2>
        <p>
          Recalculate another price in the <Link href="/">fee calculator</Link>. See the{" "}
          <Link href="/compare/amazon-vs-tiktok-shop-25">Amazon vs TikTok $25 comparison</Link>, the{" "}
          <Link href="/guides/jewelry-seller-fees-2026">jewelry seller fee guide</Link>, and the{" "}
          <Link href="/guides">guides index</Link>. Marketplace research lives on{" "}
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
