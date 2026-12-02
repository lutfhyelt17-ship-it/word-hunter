/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // base './' membuat hasil build bisa diunggah ke hosting mana pun,
  // termasuk subfolder (mis. GitHub Pages).
  base: './',
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Phaser dipisah ke file sendiri supaya cache browser lebih efisien.
        manualChunks: { phaser: ['phaser'] },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
