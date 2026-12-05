import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Adds canonical / og:url / absolute og:image only when SITE_URL is provided (domain confirmed). */
function siteUrl(): Plugin {
  const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
  return {
    name: 'veltron-site-url',
    transformIndexHtml(html) {
      if (!site) return html;
      const tags = [
        `<link rel="canonical" href="${site}/" />`,
        `<meta property="og:url" content="${site}/" />`,
        `<meta property="og:image" content="${site}/og-image.jpg" />`,
        `<meta name="twitter:image" content="${site}/og-image.jpg" />`,
      ].join('\n    ');
      return html.replace('</head>', `    ${tags}\n  </head>`);
    },
  };
}

export default defineConfig({
  plugins: [react(), siteUrl()],
  // Relative base so the build works from any static host / sub-path.
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
