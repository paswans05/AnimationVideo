import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    '/api/preview': ['./kit/fonts/**/*', './kit/vendor/**/*', './node_modules/gsap/dist/**/*', './scripts/**/*'],
    '/api/preview-file/[...path]': ['./kit/fonts/**/*', './kit/vendor/**/*', './node_modules/gsap/dist/**/*'],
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
