import type { NextConfig } from 'next';

const gateway = process.env.GATEWAY_URL ?? 'http://127.0.0.1:8080';

const config: NextConfig = {
  transpilePackages: ['@twiggy/contracts'],
  // `pnpm typecheck` checks types; the build does not run the compiler a second time.
  typescript: { ignoreBuildErrors: true },
  poweredByHeader: false,
  // The required public contracts answer on this address as well as on the API's own.
  rewrites: async () => [
    { source: '/mcp', destination: `${gateway}/mcp` },
    { source: '/api/eval/token', destination: `${gateway}/api/eval/token` },
  ],
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'x-content-type-options', value: 'nosniff' },
        { key: 'x-frame-options', value: 'DENY' },
        { key: 'referrer-policy', value: 'same-origin' },
      ],
    },
  ],
};

export default config;
