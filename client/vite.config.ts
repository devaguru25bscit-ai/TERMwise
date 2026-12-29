import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isMobile = process.env.VITE_STANDALONE_MOBILE === 'true';

export default defineConfig({
  base: isMobile ? './' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: isMobile ? 'dist-mobile' : 'dist',
    sourcemap: false,
  },
});
