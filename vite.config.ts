import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Production (Cloudflare Pages) uses real paths: /services, /about, /contact.
// VITE_PREVIEW=1 builds a self-contained copy with relative assets and #hash navigation for previews.
const preview = process.env.VITE_PREVIEW === '1'

export default defineConfig({
  base: preview ? './' : '/',
  build: { outDir: preview ? 'dist-preview' : 'dist' },
  plugins: [react(), tailwindcss()],
})
