import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  logging: {
    // Development logs Server Action arguments, including passwords. Never log them.
    serverFunctions: false,
  },
  experimental: {
    // Bank slips may be up to 5 MB (src/lib/validation/payment.ts), plus the form.
    serverActions: { bodySizeLimit: "6mb" },
  },
  // The public courses page became the levels page.
  async redirects() {
    return [
      { source: "/courses", destination: "/levels", permanent: true },
      { source: "/de/courses", destination: "/de/levels", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
