/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingExcludes: {
    "/api/render-video/submit": ["./next.config.mjs"],
  },
};

export default nextConfig;
