/**
 * prebuild: delete hand-made SEO files from /public.
 *
 * Vercel serves files from /public BEFORE it applies vercel.json rewrites, so a static
 * public/sitemap.xml (or sitemap-index.xml / robots.txt) hides the live, database-driven
 * versions served by the API (/api/seo/*). Google then keeps reading a frozen copy.
 * Removing them at build time lets the rewrites in vercel.json take effect.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const STATIC_SEO_FILES = [
  'sitemap.xml',
  'sitemap-index.xml',
  'sitemap-products.xml',
  'sitemap-categories.xml',
  'sitemap-brands.xml',
  'sitemap-scents.xml',
  'sitemap-static.xml',
  'robots.txt',
];

for (const name of STATIC_SEO_FILES) {
  const file = path.join(publicDir, name);
  if (fs.existsSync(file)) {
    fs.rmSync(file);
    console.log(`[seo] removed static public/${name} (served dynamically from the API instead)`);
  }
}
