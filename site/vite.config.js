import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Link previews need full addresses.
process.env.VITE_SITE_URL ??= 'https://formejournal.github.io';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [svelte()],
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../dist-site', emptyOutDir: true, target: ['chrome105', 'safari16.2'], cssMinify: false, assetsInlineLimit: 0 },
});
