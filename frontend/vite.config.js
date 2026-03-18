import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') },
      '/auth': 'http://localhost:8000',
      '/log':  'http://localhost:8000',
      '/users':'http://localhost:8000',
      '/alerts':'http://localhost:8000',
      '/stats': 'http://localhost:8000',
      '/ml':   'http://localhost:8000',
      '/ws':   { target: 'ws://localhost:8000', ws: true },
    },
  },
})
