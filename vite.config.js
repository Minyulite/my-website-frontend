import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
console.log(process.env.VITE_BASE_PATH || "what the hell");
export default defineConfig({
  plugins: [react()],
  base: "/" || "/test-frontend-deployment"
})
