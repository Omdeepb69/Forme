import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [svelte()],
  base: './',
  define: { __LAB__: JSON.stringify(process.env.FORME_LAB === '1'), __VERSION__: JSON.stringify(process.env.FORME_VERSION ?? pkg.version) },
  build: { target: 'chrome105', cssMinify: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
