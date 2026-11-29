import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { DEV_SECURITY_HEADERS } from './src/shared/security'
import { ocrAliases } from './vite.ocr-alias'

/**
 * The dev server sends the shipped policy, relaxed only for Vite's inline
 * refresh preamble and its HMR websocket. Production keeps the strict one.
 */

export default defineConfig({
  plugins: [react(), cloudflare()],
  resolve: { alias: ocrAliases },
  server: {
    headers: { ...DEV_SECURITY_HEADERS },
  },
})
