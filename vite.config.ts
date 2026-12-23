import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    // Vite 8 rejects unknown Host headers. A leading dot matches any
    // *.devtunnels.ms subdomain, so new dev tunnels work without edits.
    allowedHosts: ['.devtunnels.ms'],
  },
})