import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.ARCHIVE_SITE || 'https://qindanan.github.io',
  base: process.env.ARCHIVE_BASE ?? '/Research-Archive',
  trailingSlash: 'always',
  output: 'static',
});
