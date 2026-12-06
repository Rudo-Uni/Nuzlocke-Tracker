import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json';

export default defineConfig({
  // Relative paths so the built site works at any address, including
  // GitHub Pages' https://<user>.github.io/<repo>/.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  plugins: [
    react(),
    VitePWA({
      // 'prompt': when a new version is published, the app shows an
      // "update available" banner instead of silently swapping code mid-run.
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      workbox: {
        // App code plus the pixel font, so everything works offline.
        globPatterns: ['**/*.{js,css,html,woff2}'],
        // Keep sprites once they've been seen, so the party still shows offline.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokemon-sprites',
              expiration: { maxEntries: 1200, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Infinite Fusion's list of drawn custom sprites (big; changes monthly).
            urlPattern: /^https:\/\/raw\.githubusercontent\.com\/infinitefusion\/pif-downloadables\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'infinite-fusion-lists', cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      manifest: {
        name: 'Nuzlocke Tracker',
        short_name: 'Nuzlocke',
        description: 'Track Nuzlocke runs: encounters, party and battle help.',
        theme_color: '#8fd3f5',
        background_color: '#7cc46a',
        display: 'standalone',
        start_url: '.',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
});
