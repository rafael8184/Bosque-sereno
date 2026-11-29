import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Dos versiones desde el mismo código:
 *  - `vite build`            → app de escritorio (Electron), sin ninguna conexión permitida.
 *  - `vite build --mode web` → versión instalable para iPhone (GitHub Pages), que solo puede
 *                               hablar con la API de Google Drive.
 */
export default defineConfig(({ mode }) => {
  const web = mode === 'web';
  const base = web ? process.env.WEB_BASE ?? '/Bosque-sereno/' : './';
  return {
    base,
    publicDir: web ? 'web-public' : false,
    plugins: [
      react(),
      {
        name: 'csp-y-metadatos',
        apply: 'build',
        transformIndexHtml: (html: string) => {
          if (!web) return html.replace(' ws://localhost:5173', '');
          return html
            .replace(" ws://localhost:5173", " https://www.googleapis.com; manifest-src 'self'; worker-src 'self'")
            .replace(
              '<title>Bosque Sereno</title>',
              `<title>Bosque Sereno</title>
    <link rel="manifest" href="${base}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Bosque Sereno" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="theme-color" content="#0e1712" />
    <meta name="robots" content="noindex" />`,
            );
        },
      },
    ],
    build: {
      outDir: web ? 'out/web' : 'out/renderer',
      emptyOutDir: true,
      target: web ? ['safari15', 'chrome110'] : 'chrome120',
      chunkSizeWarningLimit: 1500,
    },
    server: { port: 5173, strictPort: true },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
    },
  };
}) as any;
