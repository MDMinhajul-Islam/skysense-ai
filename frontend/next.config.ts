import type { NextConfig } from "next";

// Windows sandboxed builds cannot open Turbopack's loopback child-process channel.
// Linux/CI keeps the safer child-process runtime.
const pluginRuntime: "forceWorkerThreads" | "childProcesses" = process.platform === "win32" ? "forceWorkerThreads" : "childProcesses";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: { optimizePackageImports: ["lucide-react", "recharts"], turbopackPluginRuntimeStrategy: pluginRuntime },
  async rewrites() {
    return [{ source: "/open-meteo/:path*", destination: "https://api.open-meteo.com/:path*" }];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" }
    ] }];
  }
};
export default nextConfig;

