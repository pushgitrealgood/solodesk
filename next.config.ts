import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // a stray package-lock.json in the home folder otherwise confuses root detection
  turbopack: { root: __dirname },
  // the app is one page per client plus the overview; old section URLs land on the overview
  async redirects() {
    return [
      { source: "/app/clients", destination: "/app", permanent: false },
      { source: "/app/projects/:path*", destination: "/app", permanent: false },
      { source: "/app/invoices", destination: "/app#invoices", permanent: false },
      { source: "/app/money", destination: "/app#money", permanent: false },
      { source: "/app/tax", destination: "/app#tax", permanent: false },
    ];
  },
};

export default nextConfig;
