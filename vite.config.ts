import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // API local (`npm run dev:api`, ADR-002): mesma origem que na Vercel, sem CORS.
  server: {
    proxy: {
      "/api": "http://localhost:4111",
    },
  },
})
