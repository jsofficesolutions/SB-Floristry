import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.sbfloristry.co.uk',

  // Enforce consistent trailing slashes across your whole site to prevent duplicate content indexing
  trailingSlash: 'always',

  // Hybrid rendering compiles the site statically, while letting API routes & middleware run SSR
  output: 'hybrid',
  adapter: cloudflare(),

  redirects: {
    '/weddings': { status: 301, destination: '/weddings-events/' },
    '/corporate/hotels': { status: 301, destination: '/corporate/hotels-boutiques/' },
    '/corporate/funerals-overflow': { status: 301, destination: '/trade/funeral-directors/' },
    '/collections/gothic': { status: 301, destination: '/edits/gothic/' },
    '/collections/weddings': { status: 301, destination: '/weddings-events/' },
    '/collections/sympathy': { status: 301, destination: '/funerals/' },
    '/subscriptions': { status: 301, destination: '/bespoke-bouquets/' },
    '/success': { status: 301, destination: '/bespoke-bouquets/' },
    '/occasion-finder': { status: 301, destination: '/bespoke-bouquets/' },
  },

  integrations: [
    tailwind(),
    sitemap({
      // Exclude noindex utility/legal pages and legacy paths; keep /trade/funeral-directors indexed
      filter: (page) =>
        !page.includes('/client-payment') &&
        !page.includes('/studio') &&
        !page.includes('/privacy-policy') &&
        !page.includes('/terms') &&
        !page.includes('/success') &&
        !page.includes('-copy') &&
        !page.includes('untitled'),
    }),
  ],
  image: {
    domains: ['cdn.shopify.com'],
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
