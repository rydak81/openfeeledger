import Link from "next/link";
import { canonical } from "@/lib/site";
import { GUIDE_PATH } from "@/lib/jewelry-guide";

export const metadata = {
  ...canonical("/guides"),
  title: "Seller fee guides | OpenFeeLedger",
  description:
    "Citation-ready US marketplace fee guides built from the verified OpenFeeLedger dataset. Unknown costs stay unpublished.",
};

export default function GuidesPage() {
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Seller fee guides</h1>
          <p>Each guide is calculated from the verified dataset. Unknown values stay unpublished.</p>
        </div>
      </div>
      <article className="panel compareBlock">
        <h2>
          <Link href={GUIDE_PATH}>Jewelry seller fees in 2026</Link>
        </h2>
        <p>
          Compare Amazon US, Walmart US, eBay US, TikTok Shop US, and Etsy jewelry fees at $50, $250, and
          $400.
        </p>
      </article>
      <article className="panel compareBlock">
        <h2>
          <Link href="/compare/amazon-vs-tiktok-shop-25-2027">
            Amazon vs TikTok Shop fees on a $25 item (2027)
          </Link>
        </h2>
        <p>Compare Amazon US Kitchen and TikTok Shop US Kitchenware fees on a $25 item.</p>
      </article>
      <article className="panel compareBlock">
        <h2>
          <Link href="/compare/amazon-vs-tiktok-shop-25">Amazon US vs TikTok Shop US on a $25 item</Link>
        </h2>
        <p>Compare modeled seller fees for the same $25 item on Amazon US and TikTok Shop US.</p>
      </article>
      <article className="panel compareBlock">
        <h2>
          <Link href="/compare/ebay-vs-etsy-40">eBay US vs Etsy US on a $40 item</Link>
        </h2>
        <p>Compare modeled seller fees for the same $40 item on eBay US and Etsy US.</p>
      </article>
    </>
  );
}
