import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the site under /<repo>/; the deploy workflow sets BASE_PATH, local dev stays at '/'.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Frontend Practice',
        short_name: 'FE Practice',
        description: 'Frontend interview practice and a 2026 engineering blog reading list.',
        id: base,
        start_url: base,
        scope: base,
        display: 'standalone',
        // Same value as --accent in src/index.css (colour tokens can't be read here).
        theme_color: '#5e6ad2',
        background_color: '#5e6ad2',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the app shell is precached; Pyodide, CheerpJ and Sandpack's bundler load from their CDNs.
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts' },
          },
        ],
      },
    }),
  ],
  // Local practice tool: the main chunk carries the quiz markdown and the question chunk carries Sandpack.
  build: { chunkSizeWarningLimit: 1000 },
});
