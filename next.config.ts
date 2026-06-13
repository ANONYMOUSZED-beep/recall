import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Saved pages can have favicons/og:images from anywhere; allow any https host.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
