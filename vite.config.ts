import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: the same build works at the custom domain root (https://410stadium.com/) and at
// the GitHub Pages project path (https://<owner>.github.io/410stadium/), because routing uses hashes.
export default defineConfig({
  base: './',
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
