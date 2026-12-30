import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
  },
  preview: {
    host: true,
    port: 8770,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'bundle',
    sourcemap: false,
  },
});
