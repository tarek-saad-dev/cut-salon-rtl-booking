import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "casher-five.vercel.app",
      },
    ],
  },
  // Legacy short branch URLs (linked from older profiles/posts). Query strings such as UTM tags are preserved.
  // Shareable link to the animated «إزاي CUT CLUB بيشتغل؟» stories (a static page in public/).
  async rewrites() {
    return [{ source: "/cut-club/story", destination: "/cut-club-story.html" }];
  },
  async redirects() {
    return [
      { source: "/gleem", destination: "/branches/gleem", statusCode: 301 },
      { source: "/camp-caesar", destination: "/branches/camp-caesar", statusCode: 301 },
    ];
  },
  async headers() {
    return [
      // Stable public filenames are deliberately not immutable. No HTML or API caching.
      ...["/hero-1280.webp", "/hero-1672.webp", "/hero_vertical-480.webp", "/hero_vertical-941.webp"].map(source => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, must-revalidate" }],
      })),
      {
        // Public booking entry must never be frozen for a year in the CDN/RSC cache.
        source: "/book",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
        ],
      },
      {
        source: "/book/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
