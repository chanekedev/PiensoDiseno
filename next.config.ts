import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "localhost";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Public pages prerender into a static shell; content reads use 'use cache'
  // and are invalidated by tag when the studio publishes.
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    // IMAGE_OPTIMIZATION=off serves the originals untouched. A fallback for hosts
    // whose resizer is limited or metered; uploads are already shrunk to WebP.
    unoptimized: process.env.IMAGE_OPTIMIZATION === "off",
    // Only our own Supabase public buckets; every other host is refused.
    remotePatterns: [
      { protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" },
      ...(supabaseHost === "127.0.0.1" || supabaseHost === "localhost"
        ? [{ protocol: "http" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
        : []),
    ],
    formats: ["image/avif", "image/webp"],
    // Editorial widths: phone, tablet, half-grid, full content column, wide hero.
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560],
    imageSizes: [96, 160, 256, 384, 512],
    qualities: [60, 75, 90],
    // Object paths are uuids and never overwritten, so optimised copies can live long.
    minimumCacheTTL: 60 * 60 * 24 * 365,
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
