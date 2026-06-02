import type { NextConfig } from "next";

// SecureSync web prototype is a fully static site: no server, no API routes,
// no uploads. Everything runs in the browser against local demo data.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
