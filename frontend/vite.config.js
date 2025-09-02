import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const frontendPort = Number(process.env.APP_FRONTEND_PORT) || 5173
const backendPort = Number(process.env.APP_BACKEND_PORT) || 5001
const backendOrigin = process.env.APP_BACKEND_ORIGIN || `http://localhost:${backendPort}`

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: frontendPort,
    proxy: {
      '/api': {
        target: backendOrigin,
        changeOrigin: true,
        secure: false,
      },
    },
  },
})

