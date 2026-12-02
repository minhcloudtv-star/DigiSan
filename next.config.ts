import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: { root: process.cwd() },
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
