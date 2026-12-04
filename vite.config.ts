import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const rawPin = (process.env.VITE_ACCESS_PIN || '1234').trim();
const pinHash = createHash('sha256').update(rawPin).digest('hex');
const pinLength = rawPin.length;
const basePath = process.env.VITE_BASE_PATH || '/';

export default defineConfig({
  base: basePath,
  define: {
    __APP_PIN_HASH__: JSON.stringify(pinHash),
    __APP_PIN_LENGTH__: JSON.stringify(pinLength),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'School Test Trainer',
        short_name: 'Test Trainer',
        description: 'Mobile-first school test trainer with flashcards, practice, and mock tests.',
        theme_color: '#4f46e5',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        start_url: basePath,
        scope: basePath,
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
});
