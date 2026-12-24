import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!origin) return [];
  return ["/", "/amazon-2027", "/compare/amazon-vs-tiktok-shop-25", "/sources", "/changelog", "/developers"].map((path) => ({
    url: new URL(path, origin).href,
  }));
}
