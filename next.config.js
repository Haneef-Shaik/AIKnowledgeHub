/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  
  experimental: {
    serverActions: {
      allowedOrigins: ['*'],
    },
  },

  // Updated Turbopack configuration (replaces experimental.turbo)
  turbo: {
    resolveExtensions: [
      '.mdx',
      '.tsx',
      '.ts',
      '.jsx',
      '.js',
      '.mjs',
      '.json',
    ],
  },

  // Ensure server-side only packages don't get bundled for client
  serverExternalPackages: ['mongodb', 'pdf-parse', 'bcryptjs'],

  images: {
    domains: ['images.pexels.com'],
  },

  // Webpack configuration for proper module resolution
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        dns: false,
        child_process: false,
        tls: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;