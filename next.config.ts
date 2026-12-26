import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Do not advertise the framework version in response headers.
  poweredByHeader: false,
  // Serve modern image formats to browsers that support them.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // The E2E dev server uses its own directory so it never shares a webpack
  // cache with a developer's running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
