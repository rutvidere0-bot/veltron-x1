// Writes public/robots.txt and (only when SITE_URL is set) public/sitemap.xml. Runs in `prebuild`.
// Set the domain once it is confirmed:  SITE_URL=https://your-domain.com npm run build
import { writeFileSync } from 'node:fs';
const site = (process.env.SITE_URL || '').replace(/\/+$/, '');
const robots = ['User-agent: *', 'Allow: /', site ? `Sitemap: ${site}/sitemap.xml` : '# Sitemap: add SITE_URL at build time once the domain is confirmed'].join('\n') + '\n';
writeFileSync('public/robots.txt', robots);
if (site) {
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n`;
  writeFileSync('public/sitemap.xml', xml);
  console.log('seo: robots.txt + sitemap.xml for', site);
} else console.log('seo: robots.txt written; sitemap.xml skipped (no SITE_URL)');
