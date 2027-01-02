import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!origin) return [];
  return ["/", "/amazon-2027", "/guides", "/guides/jewelry-seller-fees-2026", "/compare/amazon-vs-tiktok-shop-25", "/compare/amazon-vs-tiktok-shop-25-2027", "/compare/ebay-vs-etsy-40", "/sources", "/changelog", "/developers", "/llms.txt"].map((path) => ({
    url: new URL(path, origin).href,
  }));
}
