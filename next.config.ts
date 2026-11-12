import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Embedded Postgres ships WebAssembly; load it from node_modules as-is.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
