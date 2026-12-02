import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old URLs from before the sales module moved under /sales.
  async redirects() {
    return ["dashboard", "pipeline", "quotations"].map((page) => ({
      source: `/${page}`,
      destination: `/sales/${page}`,
      permanent: false,
    }));
  },
};

export default nextConfig;
