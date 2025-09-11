import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev proxy to backend; override with VITE_BACKEND_ORIGIN if set
const backendOrigin = process.env.VITE_BACKEND_ORIGIN || `http://localhost:${process.env.BACKEND_PORT || 5001}`

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: backendOrigin,
        changeOrigin: true,
        // Do not rewrite path; backend already expects /api/*
      },
    },
  },
  test: {
    environment: 'jsdom',
  },
})
