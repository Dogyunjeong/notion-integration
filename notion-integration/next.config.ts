import type { NextConfig } from 'next';

// Native Node libraries that must never be bundled (they require node core modules
// like net/zlib/querystring). serverExternalPackages covers route handlers, but the
// instrumentation compilation needs the webpack externals callback below too.
const SERVER_EXTERNAL_PACKAGES = [
  '@google-analytics/data',
  'google-gax',
  '@grpc/grpc-js',
  'gcp-metadata',
  'mongodb',
  'node-cron',
];

const nextConfig: NextConfig = {
  serverExternalPackages: SERVER_EXTERNAL_PACKAGES,
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals ?? []), ...SERVER_EXTERNAL_PACKAGES];
    }
    return config;
  },
};

export default nextConfig;
