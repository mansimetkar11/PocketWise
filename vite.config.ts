
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PocketWise',
        short_name: 'PocketWise',
        description: 'Your Money. Your Control.',
        theme_color: '#102A43',
        background_color: '#F5F8FC',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pocketwise-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pocketwise-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
