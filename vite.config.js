import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  preview: {
    port: 8770,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'bundle',
    sourcemap: false,
  },
});
