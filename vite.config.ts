import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// In development the app calls /api and Vite forwards it to the Next API on
// port 3000, so the session cookie stays first-party.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  css: {
    postcss: './postcss.config.js'
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.API_ORIGIN || 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
