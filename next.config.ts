import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  agentRules: false,
  // 같은 와이파이의 휴대폰에서 개발 서버를 열 수 있게 (192.168.x.x)
  allowedDevOrigins: ["192.168.*.*"],
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
