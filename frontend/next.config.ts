import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Read with fs at runtime, so make sure they ship with every server function.
  outputFileTracingIncludes: { "/**": ["./data/*.json"] },
};

export default nextConfig;
