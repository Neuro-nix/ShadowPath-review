import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react()],
  build: {
    target: 'es2020',
    modulePreload: false,
    // Single script for offline.mjs. The web build fetches only the artwork it displays.
    rolldownOptions: { output: { codeSplitting: false } },
    assetsInlineLimit: 4096,
  },
})
