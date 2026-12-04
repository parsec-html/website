import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { codeTheme } from '@parsec/brand/code-theme';

export default defineConfig({
  site: 'https://parsec.tools',
  trailingSlash: 'always',
  integrations: [
    sitemap(),
  ],
  markdown: {
    // wrap: long code lines wrap instead of scrolling the block sideways.
    shikiConfig: { theme: codeTheme, wrap: true },
  },
  vite: {
    // Native modules used only at build time for the social cards.
    ssr: { external: ['@resvg/resvg-js', 'satori'] },
    // Keep the favicons as files rather than data URIs; small stylesheets
    // may still be inlined.
    build: { assetsInlineLimit: (path) => (/\.(svg|png)$/.test(path) ? false : undefined) },
  },
});
