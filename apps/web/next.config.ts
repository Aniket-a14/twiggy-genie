import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@twiggy/contracts'],
  // `pnpm typecheck` checks types; the build does not run the compiler a second time.
  typescript: { ignoreBuildErrors: true },
  poweredByHeader: false,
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
