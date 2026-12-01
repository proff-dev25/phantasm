import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5190,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4190',
        changeOrigin: true,
        // Multi-page audits can take several minutes (Playwright × N routes).
        timeout: 600_000,
        proxyTimeout: 600_000,
      },
    },
  },
});
