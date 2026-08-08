/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }]
  },
  serverExternalPackages: ['pg', 'pg-cloudflare', 'bcryptjs', 'puppeteer-core', '@sparticuz/chromium'],
  outputFileTracingIncludes: {
    '/api/generate/*': ['./lib/ai/templates/*.json'],
    '/generator/*': ['./lib/ai/templates/*.json']
  },
  serverRuntimeConfig: {
    hostname: '0.0.0.0',
    port: 3002
  },
  webpack: (config, { isServer, webpack }) => {
    // Edge runtime guard: ensure `fs`/`path`/etc are NEVER statically imported in
    // any module that ends up in an edge route. Tree-shake them out by aliasing
    // to false (Webpack stub) so static analysis doesn't choke.
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
        util: false,
        os: false
      };
    }
    // Speed up build: reduce module discovery cost by ignoring test/types files
    config.module.rules.push({
      test: /\.test\.(ts|tsx|js|jsx)$/,
      loader: 'ignore-loader'
    });
    // Ensure pg is treated as Node-only module (server-only). For client bundles,
    // webpack would otherwise try to resolve it. Mark it as external in client.
    if (!isServer) {
      config.externals = [
        ...(config.externals || []),
        'pg',
        'pg-cloudflare',
        'bcryptjs'
      ];
    }
    return config;
  },
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  productionBrowserSourceMaps: false
};

module.exports = nextConfig;