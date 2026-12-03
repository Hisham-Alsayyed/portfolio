// Assembles the public, static site into dist/ for Vercel (or any static host).
// The dashboard (admin/), server code and private data are never included.
import { cpSync, mkdirSync } from 'fs';
mkdirSync('dist', { recursive: true });
for (const p of ['index.html', 'css', 'js', 'assets', 'robots.txt', 'sitemap.xml']) {
  try { cpSync(p, 'dist/' + p, { recursive: true }); } catch (e) { console.error('skip', p, e.code || e.message); }
}
mkdirSync('dist/data', { recursive: true });
cpSync('data/content.json', 'dist/data/content.json');
console.log('static site assembled in dist/');
