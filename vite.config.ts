import { defineConfig } from 'vite';

// `base: './'` lets the built game in dist/ be served from any folder.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 2000,
  },
});
