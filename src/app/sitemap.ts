import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.APP_URL || "https://devrel-attribution-engine.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
