import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { canonical, origin } from "@/lib/site";
import { usd, pct } from "@/lib/format";
import {
  GUIDE_PATH,
  GUIDE_PRICES,
  jewelryQuote,
  jewelryRows,
  listingPublished,
  perOrderPublished,
  processingDisplay,
  scheduleLabel,
} from "@/lib/jewelry-guide";

const title = "How much do marketplaces charge to sell jewelry in 2026?";
const description =
  "Jewelry seller fees for Amazon US, Walmart US, eBay US, TikTok Shop US, and Etsy, calculated from the verified OpenFeeLedger 2026 dataset at $50, $250, and $400.";

export const metadata = {
  ...canonical(GUIDE_PATH),
  title: title + " | OpenFeeLedger",
  description,
};

function money(value: number | null | undefined) {
  return value == null ? "Not published" : usd(value);
}

function fixedFee(value: number | "Included" | "Not published") {
  return typeof value === "number" ? usd(value) : value;
}

export default function JewelrySellerFeesPage() {
  const rows = jewelryRows();
  const quotes = Object.fromEntries(
    GUIDE_PRICES.map((price) => [price, rows.map(({ slug }) => jewelryQuote(slug, price))]),
  ) as Record<(typeof GUIDE_PRICES)[number], ReturnType<typeof jewelryQuote>[]>;
  const at400 = quotes[400];
  const pageUrl = origin ? new URL(GUIDE_PATH, origin).href : GUIDE_PATH;
  const latestVerified = rows.map((row) => row.marketplace.verifiedAt).sort().at(-1);
  const faq = [
    {
      question: "How much do marketplaces charge to sell jewelry in 2026?",
      answer:
        "On a $400 jewelry sale with no buyer shipping, the verified dataset calculates Amazon US fees of " +
        money(at400[0].totalMarketplaceFees) +
        ", Walmart US fees of " +
        money(at400[1].totalMarketplaceFees) +
        ", eBay US fees of " +
        money(at400[2].totalMarketplaceFees) +
        ", TikTok Shop US fees of " +
        money(at400[3].totalMarketplaceFees) +
        ", and Etsy fees of " +
        money(at400[4].totalMarketplaceFees) +
        ". Product cost, fulfillment, and ads are not published in this guide, so net profit stays unpublished.",
    },
    {
      question: "What is the Amazon US jewelry referral fee?",
      answer:
        scheduleLabel("amazon") +
        " The minimum referral fee is $0.30. Verified " +
        rows[0].marketplace.verifiedAt +
        ".",
    },
    {
      question: "Does eBay US use a separate jewelry fee?",
      answer: scheduleLabel("ebay") + " Verified " + rows[2].marketplace.verifiedAt + ".",
    },
    {
      question: "Is TikTok Shop US jewelry one rate?",
      answer: scheduleLabel("tiktok-shop") + " Verified " + rows[3].marketplace.verifiedAt + ".",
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
        about: "US marketplace jewelry seller fees",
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

  return (
    <div className="jewelryGuide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="pageTitle">
        <div>
          <h1>{title}</h1>
          <p>
            Figures come from the verified jewelry category in the OpenFeeLedger dataset. Shopify US has no
            jewelry category in that dataset, so it is left out.
          </p>
        </div>
        <Link className="btn" href="/">
          Open calculator <ArrowUpRight size={16} />
        </Link>
      </div>

      <article className="panel compareCite">
        <h2>Short answer</h2>
        <p>{faq[0].answer}</p>
        <p>
          Amazon US and Walmart US use a marginal jewelry schedule: 20% on the portion up to $250, then 5%
          above that. At $250 the Amazon and Walmart referral fee is {money(quotes[250][0].referralFee)}. At
          $400 it is {money(at400[0].referralFee)}. eBay US jewelry stays on the published whole-sale rate
          below $5,000. Etsy charges its published transaction fee plus listing and payment processing.
        </p>
      </article>

      {GUIDE_PRICES.map((price) => (
        <section className="panel compareBlock" key={price}>
          <h2>Jewelry fees on a {usd(price)} sale</h2>
          <p>
            Item price {usd(price)}. Buyer shipping {usd(0)}. Totals are calculated by the fee engine.
            Unpublished fields display as Not published.
          </p>
          <div className="compareTableWrap">
            <table className="compareTable">
              <thead>
                <tr>
                  <th>Marketplace</th>
                  <th>Category</th>
                  <th>Referral or final value schedule</th>
                  <th>Referral fee</th>
                  <th>Per-order fee</th>
                  <th>Listing fee</th>
                  <th>Payment processing</th>
                  <th>Total fees</th>
                  <th>Net after fees</th>
                  <th>Net profit</th>
                  <th>Verified</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ slug, marketplace, category }, index) => {
                  const quote = quotes[price][index];
                  return (
                    <tr key={marketplace.slug}>
                      <td>{marketplace.name}</td>
                      <td>{category.label}</td>
                      <td>{scheduleLabel(slug)}</td>
                      <td>{money(quote.referralFee)}</td>
                      <td>{perOrderPublished(slug) ? money(quote.perOrderFee) : "Not published"}</td>
                      <td>{listingPublished(slug) ? money(quote.listingFee) : "Not published"}</td>
                      <td>{fixedFee(processingDisplay(slug, quote))}</td>
                      <td>{money(quote.totalMarketplaceFees)}</td>
                      <td>{money(quote.netAfterMarketplaceFees)}</td>
                      <td>{quote.netProfit == null ? "Not published" : money(quote.netProfit)}</td>
                      <td>{marketplace.verifiedAt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="panel compareBlock">
        <h2>Tier thresholds and category caveats</h2>
        <ul>
          {rows.map(({ slug, marketplace, category }) => (
            <li key={marketplace.slug}>
              {marketplace.name}: {category.label}. {scheduleLabel(slug)}
              {category.minFee == null ? " Minimum fee: Not published." : " Minimum fee: " + usd(category.minFee) + "."}{" "}
              Tier mode: {category.tierMode}. Verified {marketplace.verifiedAt}.{" "}
              <a className="textLink" href={marketplace.sourceUrl} target="_blank" rel="noreferrer">
                Official source <ArrowUpRight size={15} />
              </a>
            </li>
          ))}
        </ul>
        <p>
          Effective rates on the tables are total modeled marketplace fees divided by the item price:{" "}
          {rows.map(({ marketplace }, index) => marketplace.shortName + " " + pct(at400[index].effectiveFeeRatePct)).join(", ")}{" "}
          on a $400 sale.
        </p>
      </section>

      <section className="panel compareBlock">
        <h2>Questions</h2>
        {faq.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section className="panel compareBlock">
        <h2>Methodology</h2>
        <ul>
          <li>Each row uses the dataset category whose comparable key is jewelry.</li>
          <li>Buyer shipping is $0.00. Sales tax is omitted, so eBay fees use the item price only.</li>
          <li>Net after fees is item revenue minus modeled marketplace fees. It is not profit.</li>
          <li>Product cost, fulfillment, ads, and net profit stay Not published because those inputs are unknown.</li>
          <li>A missing per-order fee, listing fee, or minimum fee is shown as Not published, not as $0.00.</li>
          <li>Shopify US is omitted because the dataset has no jewelry category for that channel.</li>
        </ul>
      </section>

      <section className="panel compareBlock">
        <h2>Related pages</h2>
        <p>
          Recalculate another jewelry price in the <Link href="/">fee calculator</Link>. See the{" "}
          <Link href="/changelog">fee changelog</Link>, the{" "}
          <Link href="/compare/amazon-vs-tiktok-shop-25">Amazon vs TikTok $25 comparison</Link>, and the{" "}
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
    </div>
  );
}
