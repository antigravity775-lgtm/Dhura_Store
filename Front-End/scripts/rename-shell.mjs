/**
 * postbuild: dist/index.html -> dist/app-shell.html
 *
 * Vercel serves a static dist/index.html for "/" BEFORE vercel.json rewrites run, so the home
 * page could never be rendered by api/ssr.js (Google kept seeing the hand-written <title>).
 * With no index.html, "/" falls through to the rewrite -> /api/ssr?type=home, and every other
 * SPA route falls back to /app-shell.html (same React app, same assets).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const from = path.join(dist, 'index.html');
const to = path.join(dist, 'app-shell.html');

if (fs.existsSync(from)) {
  fs.renameSync(from, to);
  console.log('[seo] dist/index.html -> dist/app-shell.html (so "/" is rendered by api/ssr.js)');
} else {
  console.log('[seo] dist/index.html not found, nothing to rename');
}
