import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/knowledge/:path*.md",
      headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }],
    }];
  },
  async redirects() {
    return [
      {
        source: "/projects/agentic-recommendation",
        destination: "/projects/cinemind",
        permanent: true,
      },
      {
        source: "/og/projects/agentic-recommendation",
        destination: "/og/projects/cinemind",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [
      {
        source: "/api/ask",
        destination: "http://localhost:8000/api/ask",
      },
    ];
  },
};

export default nextConfig;
