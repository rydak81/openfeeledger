import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "/",
      lastModified: new Date("2026-12-18"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
