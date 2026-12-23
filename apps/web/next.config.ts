import type { NextConfig } from 'next';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  devIndicators: false,
  transpilePackages: ['@tenderdekho/shared'],
  // The browser only ever talks to this origin; /api is proxied to services/api so
  // the session cookie stays first-party. TenderProcure is never called from here.
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
      { source: '/healthz', destination: `${apiOrigin}/healthz` },
    ];
  },
};

export default nextConfig;
