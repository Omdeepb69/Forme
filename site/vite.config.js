import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Link previews need full addresses. The publishing workflow passes the real one.
process.env.VITE_SITE_URL ??= 'https://omdeepb69.github.io/Forme';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [svelte()],
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../dist-site', emptyOutDir: true, target: ['chrome105', 'safari16.2'], cssMinify: false, assetsInlineLimit: 0 },
});
