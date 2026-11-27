import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      // En producción no se permite ninguna conexión (ni siquiera a localhost).
      name: 'csp-produccion',
      apply: 'build',
      transformIndexHtml: (html: string) => html.replace(" ws://localhost:5173", ''),
    },
  ],
  build: {
    outDir: 'out/renderer',
    emptyOutDir: true,
    target: 'chrome120',
    chunkSizeWarningLimit: 1500,
  },
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as any);
