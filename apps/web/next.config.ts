import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev server logs Server Action arguments by default, which would include passwords.
  logging: { serverFunctions: false },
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
