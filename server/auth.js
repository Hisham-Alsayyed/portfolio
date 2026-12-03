'use strict';
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const cfg = require('./config');
const { readPrivate, writePrivate } = require('./storage');

/** Hash comes from data/private/admin.json (set via dashboard) first, then .env ADMIN_PASSWORD_HASH. */
async function currentHash() {
  const p = await readPrivate();
  return p.passwordHash || cfg.envPasswordHash;
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: 'tooManyAttempts', message: 'Too many failed attempts. Try again in 15 minutes.' })
});

/** Rejects cross-origin state-changing requests (defence in depth next to the CSRF token). */
function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    try { if (new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'badOrigin' }); }
    catch (e) { return res.status(403).json({ error: 'badOrigin' }); }
  }
  next();
}

const requireAdmin = (req, res, next) => {
  if (!req.session || !req.session.admin) return res.status(401).json({ error: 'unauthorized' });
  next();
};

const requireCsrf = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const token = req.get('x-csrf-token');
  if (!token || !req.session || !req.session.csrf || !safeEqual(token, req.session.csrf)) return res.status(403).json({ error: 'badCsrf' });
  next();
};

async function login(req, res) {
  const hash = await currentHash();
  if (!hash) return res.status(503).json({ error: 'notConfigured', message: 'Admin password is not configured. Run: npm run set-password' });
  const pw = req.body && typeof req.body.password === 'string' ? req.body.password : '';
  const ok = pw.length > 0 && pw.length <= 200 && (await bcrypt.compare(pw, hash));
  if (!ok) return res.status(401).json({ error: 'invalidCredentials' });
  req.session = { admin: true, csrf: crypto.randomBytes(24).toString('hex'), at: Date.now() };
  res.json({ ok: true, csrf: req.session.csrf });
}

const logout = (req, res) => { req.session = null; res.json({ ok: true }); };

const me = (req, res) => {
  const a = !!(req.session && req.session.admin);
  res.json({ authenticated: a, csrf: a ? req.session.csrf : null });
};

async function changePassword(req, res) {
  const { current, next } = req.body || {};
  if (typeof current !== 'string' || typeof next !== 'string') return res.status(400).json({ error: 'invalid' });
  if (next.length < 10 || next.length > 200) return res.status(422).json({ error: 'weakPassword' });
  const hash = await currentHash();
  if (!hash || !(await bcrypt.compare(current, hash))) return res.status(401).json({ error: 'invalidCredentials' });
  await writePrivate({ passwordHash: await bcrypt.hash(next, 12) });
  req.session = { admin: true, csrf: crypto.randomBytes(24).toString('hex'), at: Date.now() };
  res.json({ ok: true, csrf: req.session.csrf });
}

module.exports = { loginLimiter, sameOrigin, requireAdmin, requireCsrf, login, logout, me, changePassword };
