import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  base: '/',
  // Other HTML files are build artefacts or research notes, never app entries.
  optimizeDeps: { entries: ['index.html'] },
  build: { target: 'es2022', sourcemap: false },
  server: {
    host: '127.0.0.1',
    port: 5190,
    strictPort: true,
    watch: { ignored: ['**/.impeccable/**', '**/docs/**', '**/dist-native/**'] },
  },
})
