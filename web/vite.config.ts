import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    proxy: {
      '/graphql': process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:4000',
      '/report': process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:4000',
    },
  },
})
