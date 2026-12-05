import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      // pdf.js loads only when importing a book, which needs a connection anyway
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], globIgnores: ['**/pdf-*.js'] },
      manifest: {
        name: 'Pocket Reps',
        short_name: 'Pocket Reps',
        description: 'Flashcards and short lessons for the FDE study plan.',
        display: 'standalone',
        start_url: '/',
        background_color: '#ffd84d',
        theme_color: '#ffd84d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
})
