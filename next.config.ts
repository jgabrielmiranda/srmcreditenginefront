import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera um servidor Node mínimo em .next/standalone (usado pelo Dockerfile).
  output: "standalone",
  poweredByHeader: false,
};

export default nextConfig;
