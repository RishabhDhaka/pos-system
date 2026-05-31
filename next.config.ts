import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.1.44", "*.loca.lt", "localhost", "127.0.0.1", "0.0.0.0", "*.trycloudflare.com"],
};

export default nextConfig;
