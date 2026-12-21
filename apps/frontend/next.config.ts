import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com"],
  output: "standalone", // Required for Docker
};

export default nextConfig;
