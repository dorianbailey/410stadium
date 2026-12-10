import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from the domain root (https://410stadium.com/) with clean URLs such as /construction,
// so asset paths are absolute. The old project address (dorianbailey.github.io/410stadium/)
// is redirected to the custom domain by GitHub Pages.
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    manifest: true, // read by scripts/route-pages.mjs to preload each page's code
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three';
          if (id.includes('@react-three') || id.includes('camera-controls') || id.includes('three-stdlib')) return 'r3f';
          return undefined;
        },
      },
    },
  },
  test: {
    include: ['src/tests/**/*.test.ts'],
    environment: 'node',
  },
} as never);
