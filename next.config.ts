import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `output: "standalone"` is only needed for self-hosted / Docker
  // deployments. Vercel ignores it but having it on wastes build time and
  // disk, so we leave it off.
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
