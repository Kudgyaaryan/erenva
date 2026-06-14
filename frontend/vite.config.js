import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'  // SWC — no Babel, no browserslist, no caniuse-lite
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
})
