import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "localhost";

const isDev = process.env.NODE_ENV !== "production";
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";

/*
 * Content-Security-Policy: what the browser may load and where it may send data.
 * Scripts only from this site. 'unsafe-inline' stays because Next.js inlines
 * small bootstrap scripts in prerendered pages; a nonce would force every page
 * to render per request. Images, uploads and API calls only reach our own
 * Supabase project; frames only YouTube (no-cookie) and Vimeo; nobody may
 * frame this site, inject <base>, plugins or post forms elsewhere.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`,
  "font-src 'self'",
  `media-src 'self' blob: ${supabaseOrigin}`,
  `connect-src 'self' ${supabaseOrigin}${isDev ? " ws: wss:" : ""}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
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
