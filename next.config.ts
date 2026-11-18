import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['mysql2'],
  experimental: {
    serverActions: {
      allowedOrigins: ['*.devtunnels.ms', '*.github.dev', '*.ngrok-free.app', 'localhost:3000'],
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
