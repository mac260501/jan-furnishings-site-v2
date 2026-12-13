// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://janfurnishings.com',
  output: 'static',
  // One file per page (dist/sheers.html), so Netlify serves /sheers itself rather than redirecting to /sheers/.
  build: { format: 'file' },
  // Pages load in the background on hover or focus (touch start is added in src/scripts/page-transitions.ts),
  // so the page transition's hold is usually the minimum.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
