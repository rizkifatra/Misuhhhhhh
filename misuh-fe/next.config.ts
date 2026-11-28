import type { NextConfig } from "next";

// Local dev runs on http://misuh.localhost:3001 so it never shares cookies or OAuth settings with production (misuh.id).
const devConfig: NextConfig = {
  allowedDevOrigins: ["misuh.localhost"],
};

// STATIC_EXPORT=1 builds a static copy (used for the online preview). Normal dev/build is unaffected.
const nextConfig: NextConfig = process.env.STATIC_EXPORT
  ? {
      output: "export",
      trailingSlash: true,
      assetPrefix: "/static",
      images: { unoptimized: true },
      // The online preview is for reviewers, so it keeps the prototype controls.
      env: { NEXT_PUBLIC_PROTOTYPE: "1" },
    }
  : devConfig;

export default nextConfig;
