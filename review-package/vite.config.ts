import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react()],
  build: {
    target: 'es2020',
    modulePreload: false,
    // Keep the demo portable, including the Capacitor web fallback and the art atlases.
    rolldownOptions: { output: { codeSplitting: false } },
    assetsInlineLimit: 4_000_000,
    chunkSizeWarningLimit: 5500,
  },
})
