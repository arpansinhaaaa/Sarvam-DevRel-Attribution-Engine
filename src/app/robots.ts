import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.APP_URL || "https://devrel-attribution-engine.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/app",
          "/ambassador",
          "/api",
          "/invite",
          "/login",
          "/signup",
          "/register",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
