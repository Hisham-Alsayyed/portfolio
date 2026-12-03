/* API smoke tests. Usage: BASE=http://localhost:3111 PASSWORD=... node tests/api-smoke.mjs [--lockout]
   Backs up and restores data/content.json. --lockout runs the brute-force test last (it locks the login for 15 min). */
import fs from 'fs';
import sharp from 'sharp';

const BASE = process.env.BASE || 'http://localhost:3000';
const PASSWORD = process.env.PASSWORD;
const FILE = new URL('../data/content.json', import.meta.url);
const original = fs.readFileSync(FILE, 'utf8');
let pass = 0, fail = 0, cookie = '', csrf = '', rawCookies = [];

const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`); };
async function req(path, { method = 'GET', body, form, auth = true, token = true, headers = {} } = {}) {
  const h = { ...headers };
  if (auth && cookie) h.cookie = cookie;
  if (token && csrf && method !== 'GET') h['x-csrf-token'] = csrf;
  let b;
  if (form) b = form; else if (body !== undefined) { h['content-type'] = 'application/json'; b = JSON.stringify(body); }
  const r = await fetch(BASE + path, { method, headers: h, body: b });
  const sc = r.headers.getSetCookie?.() || [];
  if (sc.length) rawCookies = sc;
  if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
  let data = null; try { data = await r.json(); } catch (e) { /* not json */ }
  return { status: r.status, data, headers: r.headers };
}
const fileForm = (buf, name, type) => { const f = new FormData(); f.append('file', new Blob([buf], { type }), name); return f; };

try {
  const badMsg = await req('/api/contact', { method: 'POST', auth: false, token: false, body: { name: 'A', email: 'x', subject: '', message: 'short', t: 1 } });
  ok('contact: invalid input -> 422', badMsg.status === 422 && badMsg.data.errors.email && badMsg.data.errors.message);
  const trap = await req('/api/contact', { method: 'POST', auth: false, token: false, body: { name: 'Bot', email: 'b@example.com', subject: 'spam', message: 'buy cheap things now', website: 'http://spam', t: 1 } });
  ok('contact: honeypot -> silent 200 (not stored)', trap.status === 200);
  const pub = await req('/api/content', { auth: false });
  ok('public GET /api/content', pub.status === 200 && Array.isArray(pub.data.projects));
  ok('unauthenticated PUT -> 401', (await req('/api/content', { method: 'PUT', body: pub.data, auth: false })).status === 401);
  ok('unauthenticated upload -> 401', (await req('/api/upload', { method: 'POST', form: fileForm(Buffer.from('x'), 'a.png', 'image/png'), auth: false })).status === 401);
  ok('unauthenticated /api/media -> 401', (await req('/api/media', { auth: false })).status === 401);
  ok('/api/me anonymous', (await req('/api/me', { auth: false })).data.authenticated === false);
  ok('private files not served', [(await fetch(`${BASE}/data/private/admin.json`)).status, (await fetch(`${BASE}/.env`)).status, (await fetch(`${BASE}/server/config.js`)).status, (await fetch(`${BASE}/data/backups/`)).status].every((s) => s === 404));
  ok('robots.txt disallows /admin', (await (await fetch(`${BASE}/robots.txt`)).text()).includes('Disallow: /admin'));
  ok('/admin sends noindex header', ((await fetch(`${BASE}/admin/`)).headers.get('x-robots-tag') || '').includes('noindex'));

  // ---- auth ----
  const bad = await req('/api/login', { method: 'POST', body: { password: 'wrong-password' }, token: false });
  ok('wrong password -> 401', bad.status === 401);
  const login = await req('/api/login', { method: 'POST', body: { password: PASSWORD }, token: false });
  ok('login ok', login.status === 200 && !!login.data.csrf, JSON.stringify(login.data));
  csrf = login.data.csrf;
  ok('session cookie is HttpOnly + SameSite=Strict', rawCookies.some((c) => /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c)), rawCookies.join(' | '));
  const me = await req('/api/me');
  ok('/api/me authenticated', me.data.authenticated === true);
  ok('PUT without CSRF -> 403', (await req('/api/content', { method: 'PUT', body: pub.data, token: false })).status === 403);
  ok('PUT with wrong Origin -> 403', (await req('/api/content', { method: 'PUT', body: pub.data, headers: { origin: 'https://evil.example' } })).status === 403);

  // ---- validation ----
  const c = JSON.parse(JSON.stringify(pub.data));
  const badC = JSON.parse(JSON.stringify(c));
  badC.projects.push({ id: 'tmp', title: { en: 'T', ar: '' } });
  badC.projects[0].live = 'javascript:alert(1)'; badC.contact.email = 'nope'; badC.projects[0].title.en = 'x'.repeat(500); badC.profile.photo = { url: '../../etc/passwd', alt: { en: '', ar: '' } };
  const v = await req('/api/content', { method: 'PUT', body: badC });
  const paths = (v.data.errors || []).map((e) => e.path);
  ok('invalid content -> 422 with field paths', v.status === 422 && ['projects.0.live', 'contact.email', 'projects.0.title.en', 'profile.photo.url'].every((p) => paths.includes(p)), JSON.stringify(paths));
  const xss = JSON.parse(JSON.stringify(c)); xss.skills[0].name.en = '<img src=x onerror=alert(1)>'; xss.extra = 'dropme';
  const r1 = await req('/api/content', { method: 'PUT', body: xss });
  ok('PUT valid content -> 200, unknown keys dropped', r1.status === 200 && !('extra' in r1.data.content) && r1.data.content.skills[0].name.en.includes('<img'));
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  ok('content.json written to disk', saved.skills[0].name.en.includes('<img'));
  await req('/api/content', { method: 'PUT', body: c });

  // ---- backups (keep last 10) ----
  for (let i = 0; i < 12; i++) { c.facts.experience.en = String(3 + (i % 2)); await req('/api/content', { method: 'PUT', body: c }); }
  const bks = await req('/api/backups');
  ok('backups capped at 10', bks.status === 200 && bks.data.length === 10, String(bks.data.length));
  c.facts.experience.en = '3'; await req('/api/content', { method: 'PUT', body: c });
  const bad2 = await req('/api/backups/..%2f..%2fpackage.json/restore', { method: 'POST' });
  ok('backup restore rejects traversal', bad2.status >= 400);
  const before = (await req('/api/content', { auth: false })).data.facts.experience.en;
  c.facts.experience.en = '9'; await req('/api/content', { method: 'PUT', body: c });
  const latest = (await req('/api/backups')).data[0].name;
  const rs = await req(`/api/backups/${latest}/restore`, { method: 'POST' });
  ok('restore backup', rs.status === 200 && (await req('/api/content', { auth: false })).data.facts.experience.en === before);

  // ---- uploads ----
  const png = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#7c3aed' } }).png().toBuffer();
  const up = await req('/api/upload', { method: 'POST', form: fileForm(png, 'test.png', 'image/png') });
  ok('valid PNG -> webp, resized <=1600px', up.status === 200 && up.data.url.endsWith('.webp') && up.data.w === 1600 && up.data.h === 800, JSON.stringify(up.data));
  ok('random filename', /^assets\/uploads\/[a-f0-9]{16}\.webp$/.test(up.data.url));
  ok('uploaded file is served with sandbox CSP', ((await fetch(`${BASE}/${up.data.url}`)).headers.get('content-security-policy') || '').includes('sandbox'));
  ok('text renamed .png -> 415', (await req('/api/upload', { method: 'POST', form: fileForm(Buffer.from('hello world, not an image at all'), 'evil.png', 'image/png') })).status === 415);
  ok('exe renamed .jpg -> 415', (await req('/api/upload', { method: 'POST', form: fileForm(Buffer.concat([Buffer.from('MZ'), Buffer.alloc(400)]), 'evil.jpg', 'image/jpeg') })).status === 415);
  const big = Buffer.concat([png.subarray(0, 8), Buffer.alloc(3.5 * 1024 * 1024)]);
  const bigR = await req('/api/upload', { method: 'POST', form: fileForm(big, 'big.png', 'image/png') });
  ok('image > 3 MB -> 413', bigR.status === 413, String(bigR.status));
  const truncated = png.subarray(0, 60);
  ok('corrupt PNG -> 422', (await req('/api/upload', { method: 'POST', form: fileForm(truncated, 'bad.png', 'image/png') })).status === 422);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)"><rect width="5" height="5" onclick="x()"/></a><foreignObject><div>x</div></foreignObject></svg>';
  const sv = await req('/api/upload', { method: 'POST', form: fileForm(Buffer.from(svg), 'a.svg', 'image/svg+xml') });
  const svText = sv.status === 200 ? await (await fetch(`${BASE}/${sv.data.url}`)).text() : '';
  ok('SVG sanitized (script/onload/javascript:/foreignObject stripped)', sv.status === 200 && !/script|onload|onclick|javascript:|foreignObject/i.test(svText) && /<rect/.test(svText), svText);
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
  const pd = await req('/api/upload', { method: 'POST', form: fileForm(pdf, 'cv.pdf', 'application/pdf') });
  ok('PDF upload', pd.status === 200 && pd.data.url.endsWith('.pdf'));
  const jsPdf = Buffer.from('%PDF-1.4\n1 0 obj<</S /JavaScript /JS (app.alert(1))>>endobj');
  ok('PDF with JavaScript rejected', (await req('/api/upload', { method: 'POST', form: fileForm(jsPdf, 'x.pdf', 'application/pdf') })).status === 422);
  ok('upload without CSRF -> 403', (await req('/api/upload', { method: 'POST', token: false, form: fileForm(png, 'a.png', 'image/png') })).status === 403);
  ok('media list', (await req('/api/media')).data.length >= 3);

  // ---- delete ----
  ok('delete rejects traversal', [(await req('/api/upload/..%2f..%2fpackage.json', { method: 'DELETE' })).status, (await req('/api/upload/..%5c..%5cpackage.json', { method: 'DELETE' })).status].every((s) => s >= 400 && s < 500));
  c.projects.push({ id: 'tmp', visible: true, title: { en: 'T', ar: 'ت' } });
  c.projects[0].cover = { url: up.data.url, alt: { en: 'Cover', ar: 'غلاف' }, w: up.data.w, h: up.data.h };
  ok('image without alt rejected', (await req('/api/content', { method: 'PUT', body: { ...c, projects: [{ ...c.projects[0], cover: { url: up.data.url, alt: { en: '', ar: '' } } }] } })).status === 422);
  ok('PUT with cover image', (await req('/api/content', { method: 'PUT', body: c })).status === 200);
  ok('delete in-use image -> 409', (await req(`/api/upload/${up.data.file}`, { method: 'DELETE' })).status === 409);
  c.projects[0].cover = { url: '', alt: { en: '', ar: '' } }; c.projects = []; await req('/api/content', { method: 'PUT', body: c });
  const du = await req(`/api/upload/${up.data.file}`, { method: 'DELETE' });
  ok('delete unused image -> 200', du.status === 200, JSON.stringify(du.data));
  for (const u of [sv.data, pd.data]) await req(`/api/upload/${u.file}?force=1`, { method: 'DELETE' });

  // ---- password change + logout ----
  ok('change password: wrong current -> 401', (await req('/api/password', { method: 'POST', body: { current: 'nope', next: 'AnotherPass-123' } })).status === 401);
  ok('change password: weak -> 422', (await req('/api/password', { method: 'POST', body: { current: PASSWORD, next: 'short' } })).status === 422);
  const lo = await req('/api/logout', { method: 'POST' });
  ok('logout', lo.status === 200);
  ok('after logout PUT -> 401', (await req('/api/content', { method: 'PUT', body: c, token: false })).status === 401);

  if (process.argv.includes('--lockout')) {
    cookie = ''; csrf = '';
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await req('/api/login', { method: 'POST', body: { password: 'wrong' + i }, token: false })).status);
    const first = codes.indexOf(429);
    ok('login lockout: 5 failed attempts per 15 min, then 429', first > 0 && first <= 5 && codes.slice(0, first).every((s) => s === 401) && codes.slice(first).every((s) => s === 429), codes.join(','));
    ok('correct password also blocked while locked', (await req('/api/login', { method: 'POST', body: { password: PASSWORD }, token: false })).status === 429);
  }
} catch (e) { fail++; console.error('ERROR', e); }
finally {
  fs.writeFileSync(FILE, original);
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
