// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync, readFileSync } from 'node:fs';

/**
 * Where the site is served from.
 *
 * - Default: https://akerbalnerd.github.io/Portfolio/ (GitHub Pages project site).
 * - Custom domain: add `public/CNAME` containing e.g. `engineering.example.com`
 *   and the site automatically switches to https://engineering.example.com/ with base `/`.
 * - Override anything explicitly with the SITE_URL and BASE_PATH environment variables.
 */
const cnamePath = new URL('./public/CNAME', import.meta.url);
const cname = existsSync(cnamePath) ? readFileSync(cnamePath, 'utf8').trim() : '';

const site = process.env.SITE_URL || (cname ? `https://${cname}` : 'https://akerbalnerd.github.io');
const base = process.env.BASE_PATH ?? (cname ? '/' : '/Portfolio');

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  vite: {
    build: { chunkSizeWarningLimit: 1200 },
  },
});
