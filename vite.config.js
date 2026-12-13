import { defineConfig } from 'vite'
import { attachPresence } from './presence.mjs'
export default defineConfig({
  server: { watch: { usePolling: true, interval: 700, ignored: ['**/.work/**'] } },
  plugins: [
    {
      name: 'memorial-presence',
      configureServer(server) {
        attachPresence(server.httpServer)
      },
      configurePreviewServer(server) {
        attachPresence(server.httpServer)
      },
    },
  ],
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
})
