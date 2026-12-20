import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Kleuren van het manifest = --color-bg van het standaardthema (tokens.css).
const BG = '#FAF8F5';

export default defineConfig(({ command }) => ({
  // GitHub Pages: https://amerbego.github.io/setlog/
  base: command === 'build' ? '/setlog/' : '/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon-180.png'],
      manifest: {
        name: 'Setlog',
        short_name: 'Setlog',
        description: 'Trainingen loggen, rust en progressie.',
        lang: 'nl',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        theme_color: BG,
        background_color: BG,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        // Supabase nooit uit de cache.
        navigateFallbackDenylist: [/^\/auth/, /^\/rest/],
      },
    }),
  ],
  server: { host: true },
  test: { environment: 'node' },
}));
