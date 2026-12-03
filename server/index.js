'use strict';
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieSession = require('cookie-session');
const fs = require('fs/promises');
const path = require('path');
const cfg = require('./config');
const auth = require('./auth');
const store = require('./storage');
const uploads = require('./uploads');
const { validateContent } = require('./validate');
const { section } = require('./schema');
const messages = require('./messages');

if (!cfg.sessionSecret || cfg.sessionSecret.length < 32) {
  console.error('SESSION_SECRET is missing or too short (min 32 chars). Run: npm run set-password');
  process.exit(1);
}
if (!cfg.envPasswordHash) console.warn('! ADMIN_PASSWORD_HASH is not set: the dashboard login is disabled. Run: npm run set-password');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);   // correct protocol / secure cookies behind Render, Railway, nginx...

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'", 'https://api.web3forms.com'],
      frameSrc: ["'self'"],
      frameAncestors: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      ...(cfg.isProd ? { upgradeInsecureRequests: [] } : {})
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,   // public site: keeps Lighthouse / popups working
  originAgentCluster: false,
  hsts: cfg.isProd
}));
app.use(compression());
app.use(cookieSession({
  name: 'portfolio_sid', keys: [cfg.sessionSecret], httpOnly: true, sameSite: 'strict',
  secure: cfg.isProd, maxAge: 8 * 60 * 60 * 1000, overwrite: true
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api', auth.sameOrigin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

/* ------------------------------ API ------------------------------ */
const api = express.Router();
const admin = [auth.requireAdmin, auth.requireCsrf];

api.get('/content', async (req, res, next) => { try { res.json(await store.readContent()); } catch (e) { next(e); } });
api.post('/login', auth.loginLimiter, (req, res, next) => auth.login(req, res).catch(next));
api.post('/logout', auth.requireAdmin, auth.requireCsrf, auth.logout);
api.get('/me', auth.me);
api.post('/password', ...admin, (req, res, next) => auth.changePassword(req, res).catch(next));

api.post('/contact', messages.contactLimiter, (req, res, next) => messages.submit(req, res).catch(next));
messages.adminRoutes(api, admin);

api.get('/schema', auth.requireAdmin, (req, res) => res.json({ section }));

api.put('/content', ...admin, async (req, res, next) => {
  try {
    const v = validateContent(req.body);
    if (!v.ok) return res.status(422).json({ error: 'validation', errors: v.errors });
    await store.writeContent(v.value);
    res.json({ ok: true, savedAt: new Date().toISOString(), content: v.value });
  } catch (e) { next(e); }
});

api.get('/backups', auth.requireAdmin, async (req, res, next) => { try { res.json(await store.listBackups()); } catch (e) { next(e); } });
api.post('/backups/:name/restore', ...admin, async (req, res, next) => {
  try { res.json({ ok: true, content: await store.restoreBackup(req.params.name) }); } catch (e) { next(e); }
});

api.get('/media', auth.requireAdmin, async (req, res, next) => { try { res.json(await uploads.listMedia()); } catch (e) { next(e); } });
api.post('/upload', ...admin, uploads.handleUpload);
api.delete('/upload/:file', ...admin, (req, res, next) =>
  uploads.removeFile(req, res, async (url) => JSON.stringify(await store.readContent()).includes(url)).catch(next));

api.use((req, res) => res.status(404).json({ error: 'notFound' }));
app.use('/api', api);

/* ------------------------------ static site (explicit allow-list: data/private & backups are never served) ------------------------------ */
const root = cfg.root;
const noindex = (res) => res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');

const origin = (req) => `${req.protocol}://${req.get('host')}`;
app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin(req)}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin(req)}/</loc></url></urlset>\n`));
app.get('/data/content.json', async (req, res, next) => { try { res.set('Cache-Control', 'no-cache').json(await store.readContent()); } catch (e) { next(e); } });
const cache = { maxAge: '1h' };
app.use('/css', express.static(path.join(root, 'css'), cache));
app.use('/js', express.static(path.join(root, 'js'), cache));
app.use('/assets', express.static(path.join(root, 'assets'), {
  dotfiles: 'ignore', maxAge: '1d',
  setHeaders(res, file) {
    if (file.includes(`${path.sep}uploads${path.sep}`)) res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
  }
}));
app.use('/admin', (req, res, next) => { noindex(res); next(); }, express.static(path.join(root, 'admin'), { index: 'index.html' }));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function renderIndex(req, res, next) {
  try {
    let html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
    const c = await store.readContent().catch(() => null);
    if (c) {   // SEO: crawlers do not run JS, so inject title / description / OG tags server-side (English)
      const site = c.site || {}, p = c.profile || {};
      const title = site.title && site.title.en || [p.name && p.name.en, p.title && p.title.en].filter(Boolean).join(' | ');
      const desc = site.description && site.description.en || p.summary && p.summary.en;
      const meta = (re, val) => { if (val) html = html.replace(re, (m, a) => `${a}${esc(val)}"`); };
      if (title) html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
      meta(/(<meta property="og:title" content=")[^"]*"/, title);
      meta(/(<meta name="description" content=")[^"]*"/, desc);
      meta(/(<meta property="og:description" content=")[^"]*"/, desc);
      const og = site.ogImage && site.ogImage.url || p.photo && p.photo.url;
      if (og && /^assets\/[\w./-]+$/.test(og)) meta(/(<meta property="og:image" content=")[^"]*"/, `${origin(req)}/${og}`);
      meta(/(<meta property="og:url" content=")[^"]*"/, `${origin(req)}/`);
    }
    res.set('Cache-Control', 'no-cache').type('html').send(html);
  } catch (e) { next(e); }
}
app.get(['/', '/index.html'], renderIndex);
app.get('/admin', (req, res) => res.redirect(301, '/admin/'));

app.use((req, res) => res.status(404).type('text').send('Not found'));
app.use((err, req, res, next) => {   // eslint-disable-line no-unused-vars
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'badJson' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'tooLarge' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'serverError' });
});

app.listen(cfg.port, () => console.log(`Portfolio running on http://localhost:${cfg.port}  (dashboard: /admin/)`));
