import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // a stray package-lock.json in the home folder otherwise confuses root detection
  turbopack: { root: __dirname },
  // month by month now lives on Home
  async redirects() {
    return [{ source: "/app/months", destination: "/app", permanent: false }];
  },
};

export default nextConfig;
