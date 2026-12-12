// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://janfurnishings.com',
  output: 'static',
  // One file per page (dist/sheers.html), so Netlify serves /sheers itself rather than redirecting to /sheers/.
  build: { format: 'file' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
