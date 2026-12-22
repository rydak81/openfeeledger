import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: origin ? new URL("/sitemap.xml", origin).href : undefined,
  };
}
