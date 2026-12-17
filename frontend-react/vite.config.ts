import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    outDir: '../frontend',
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
    port: 5197,
    proxy: {
      '/api': 'http://localhost:5196'
    }
  }
});
