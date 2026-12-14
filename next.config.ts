import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  agentRules: false,
  // 같은 와이파이의 휴대폰에서 개발 서버를 열 수 있게 (192.168.x.x)
  allowedDevOrigins: ["192.168.*.*"],
  experimental: {
    agentUpgrade: false,
    // 30초 안에 다시 연 화면은 서버에 묻지 않고 바로 보여준다. 내 변경은 revalidatePath가 바로 비운다
    staleTimes: { dynamic: 30 },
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
