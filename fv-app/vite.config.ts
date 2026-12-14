import { defineConfig } from 'vite';

// `base: './'` keeps the bundle portable: it runs from a web root,
// from a Capacitor asset folder, or from a desktop shell.
export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', port: 3000 },
  build: { outDir: 'dist', target: 'es2022' },
});
