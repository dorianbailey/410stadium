import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Project site on GitHub Pages: https://<owner>.github.io/410stadium/
export default defineConfig({
  base: '/410stadium/',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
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
