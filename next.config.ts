import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    '/api/preview': ['./kit/fonts/**/*', './kit/vendor/**/*', './scripts/**/*'],
    '/api/preview-file/[...path]': ['./kit/fonts/**/*', './kit/vendor/**/*'],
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

export default nextConfig;
