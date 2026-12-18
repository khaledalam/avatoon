import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// The demo is deployed under the /avatoon/ path on GitHub Pages.
export default defineConfig({
  base: '/avatoon/',
  plugins: [react()],
  // English page at /avatoon/, Arabic page at /avatoon/ar/.
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        ar: resolve(__dirname, 'ar/index.html'),
      },
    },
  },
  // Ensure a single React instance even though `avatoon` is a linked local
  // package — avoids the "invalid hook call" dual-React crash.
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
});
