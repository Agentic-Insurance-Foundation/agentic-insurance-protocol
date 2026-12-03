import { join } from "node:path";
import type { NextConfig } from "next";

const root = join(process.cwd(), "..");

const config: NextConfig = {
  devIndicators: false,
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default config;
