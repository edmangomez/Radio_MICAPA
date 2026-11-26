import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Windows without Developer Mode blocks symlinks required by standalone output;
  // Docker/Linux builds enable standalone automatically.
  ...(process.env.NEXT_OUTPUT_STANDALONE === "true" || process.platform !== "win32"
    ? { output: "standalone" as const }
    : {}),
  transpilePackages: ["@micapa/shared"]
};

export default nextConfig;
