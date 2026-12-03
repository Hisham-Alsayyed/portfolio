'use strict';
/**
 * Contact form: public endpoint (honeypot + timing + rate limit), message inbox (admin) and
 * delivery settings (admin). Secrets (SMTP password) live in data/private/settings.json and are never sent to the browser.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const cfg = require('./config');

const MAX_MESSAGES = 500;
const FORMSPREE_RE = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const DEFAULTS = { provider: 'none', toEmail: '', formspreeEndpoint: '', smtp: { host: '', port: 587, secure: false, user: '', pass: '', from: '' } };

let chain = Promise.resolve();
const serial = (fn) => { const run = chain.then(fn, fn); chain = run.catch(() => {}); return run; };
async function readJson(file, fallback) { try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch (e) { return fallback; } }
async function writeJson(file, obj) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(obj, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

const clean = (v, max) => (typeof v === 'string' ? v.replace(CTRL, '').trim().slice(0, max) : '');
const loadSettings = async () => { const s = await readJson(cfg.settingsFile, {}); return { ...DEFAULTS, ...s, smtp: { ...DEFAULTS.smtp, ...(s.smtp || {}) } }; };
const publicSettings = (s) => ({ provider: s.provider, toEmail: s.toEmail, formspreeEndpoint: s.formspreeEndpoint, smtp: { ...s.smtp, pass: '', hasPass: !!s.smtp.pass } });

/* ---------------- delivery ---------------- */
async function deliver(settings, m) {
  const text = `From: ${m.name} <${m.email}>\nSubject: ${m.subject}\n\n${m.message}`;
  if (settings.provider === 'smtp') {
    const { host, port, secure, user, pass, from } = settings.smtp;
    if (!host || !settings.toEmail) throw new Error('SMTP is not fully configured');
    const tr = nodemailer.createTransport({ host, port: Number(port) || 587, secure: !!secure, auth: user ? { user, pass } : undefined, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
    await tr.sendMail({ from: from || user || settings.toEmail, to: settings.toEmail, replyTo: `${m.name.replace(/[<>"]/g, '')} <${m.email}>`, subject: `[Portfolio] ${m.subject}`, text });
    return true;
  }
  if (settings.provider === 'formspree') {
    if (!FORMSPREE_RE.test(settings.formspreeEndpoint)) throw new Error('Formspree endpoint is not configured');
    const r = await fetch(settings.formspreeEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: m.name, email: m.email, subject: m.subject, message: m.message, _replyto: m.email }), signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) throw new Error(`Formspree responded ${r.status}`);
    return true;
  }
  return null;   // provider "none": stored in the inbox only
}

/* ---------------- public: POST /api/contact ---------------- */
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: 'rateLimited' })
});

async function submit(req, res) {
  const b = req.body || {};
  // spam traps: filled honeypot or a form submitted faster than a human could (pretend success so bots learn nothing)
  if (clean(b.website, 200) || (Number.isFinite(+b.t) && Date.now() - +b.t < 2500)) return res.json({ ok: true });
  const m = { name: clean(b.name, 100), email: clean(b.email, 120), subject: clean(b.subject, 150).replace(/[\r\n]+/g, ' '), message: clean(b.message, 4000) };
  const errors = {};
  if (m.name.length < 2) errors.name = 'required';
  if (!EMAIL_RE.test(m.email)) errors.email = 'invalid';
  if (m.subject.length < 2) errors.subject = 'required';
  if (m.message.length < 10) errors.message = 'tooShort';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'validation', errors });

  const settings = await loadSettings();
  const msg = { id: crypto.randomBytes(6).toString('hex'), ...m, at: new Date().toISOString(), read: false, delivered: null, deliveryError: '' };
  try { msg.delivered = await deliver(settings, msg); } catch (e) { msg.delivered = false; msg.deliveryError = String(e.message || e).slice(0, 200); console.error('contact delivery failed:', msg.deliveryError); }
  await serial(async () => { const all = await readJson(cfg.messagesFile, []); all.unshift(msg); await writeJson(cfg.messagesFile, all.slice(0, MAX_MESSAGES)); });
  res.json({ ok: true });
}

/* ---------------- admin routes ---------------- */
function adminRoutes(api, admin) {
  api.get('/messages', admin[0], async (req, res) => res.json(await readJson(cfg.messagesFile, [])));
  api.patch('/messages/:id', ...admin, async (req, res) => {
    const read = !req.body || req.body.read !== false;
    let found = false;
    await serial(async () => { const all = await readJson(cfg.messagesFile, []); const m = all.find((x) => x.id === req.params.id); if (m) { m.read = read; found = true; await writeJson(cfg.messagesFile, all); } });
    res.status(found ? 200 : 404).json(found ? { ok: true } : { error: 'notFound' });
  });
  api.delete('/messages/:id', ...admin, async (req, res) => {
    await serial(async () => { const all = await readJson(cfg.messagesFile, []); await writeJson(cfg.messagesFile, all.filter((x) => x.id !== req.params.id)); });
    res.json({ ok: true });
  });

  api.get('/settings', admin[0], async (req, res) => res.json(publicSettings(await loadSettings())));
  api.put('/settings', ...admin, async (req, res) => {
    const b = req.body || {}, cur = await loadSettings(), sm = b.smtp || {};
    const provider = ['none', 'smtp', 'formspree'].includes(b.provider) ? b.provider : 'none';
    const toEmail = clean(b.toEmail, 120), endpoint = clean(b.formspreeEndpoint, 200);
    if (toEmail && !EMAIL_RE.test(toEmail)) return res.status(422).json({ error: 'invalidEmail' });
    if (endpoint && !FORMSPREE_RE.test(endpoint)) return res.status(422).json({ error: 'invalidEndpoint' });
    const next = {
      provider, toEmail, formspreeEndpoint: endpoint,
      smtp: {
        host: clean(sm.host, 200), port: Math.min(65535, Math.max(1, parseInt(sm.port, 10) || 587)), secure: sm.secure === true,
        user: clean(sm.user, 200), from: clean(sm.from, 200), pass: typeof sm.pass === 'string' && sm.pass ? sm.pass.slice(0, 300) : cur.smtp.pass
      }
    };
    await serial(() => writeJson(cfg.settingsFile, next));
    res.json(publicSettings(next));
  });
  api.post('/settings/test', ...admin, async (req, res) => {
    try {
      const ok = await deliver(await loadSettings(), { name: 'Portfolio test', email: 'test@example.com', subject: 'Test message', message: 'If you can read this, email delivery works.' });
      res.json({ ok: ok === true, skipped: ok === null });
    } catch (e) { res.status(502).json({ error: 'deliveryFailed', message: String(e.message || e).slice(0, 200) }); }
  });
}

module.exports = { contactLimiter, submit, adminRoutes };
