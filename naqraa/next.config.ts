import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Naqraa berada di subfolder repo yang juga punya package-lock.json sendiri.
  outputFileTracingRoot: path.join(__dirname),
  turbopack: {
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  // Renderer Remotion memakai webpack, esbuild & binary native — jangan dibundel oleh Next.
  serverExternalPackages: ["@remotion/bundler", "@remotion/renderer", "@remotion/compositor-linux-x64-gnu", "@remotion/compositor-linux-x64-musl", "esbuild"],
};

export default nextConfig;
