'use strict';
const crypto = require('crypto');
const { section } = require('./schema');

const LANGS = ['en', 'ar'];
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ID_RE = /^[\w-]{1,60}$/;
const LOCAL_ASSET = /^assets\/[\w./-]+$/;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clean = (v) => (typeof v === 'string' ? v.replace(CTRL, '').trim() : '');

function validateContent(input) {
  const errors = [];
  const err = (path, code, params = {}) => errors.push({ path: path.join('.'), code, ...params });

  const str = (v, path, { max = 200, required = false, multiline = false } = {}) => {
    if (v != null && typeof v !== 'string') { err(path, 'invalid'); return ''; }
    let s = clean(v || '');
    if (!multiline) s = s.replace(/\s*[\r\n]+\s*/g, ' ');
    if (required && !s) err(path, 'required');
    if (s.length > max) err(path, 'tooLong', { max });
    return s;
  };
  const bi = (v, path, opts) => {
    if (v != null && !isObj(v)) { err(path, 'invalid'); v = {}; }
    const out = {};
    for (const l of LANGS) out[l] = str((v || {})[l], [...path, l], opts);
    return out;
  };
  const url = (v, path, max = 300) => {
    const s = str(v, path, { max });
    if (!s) return '';
    try {
      const u = new URL(s);
      if (!['http:', 'https:'].includes(u.protocol)) throw new Error('proto');
    } catch (e) { err(path, 'invalidUrl'); }
    return s;
  };
  const assetPath = (v, path, { pdf = false, allowRemote = false, allowPdf = false } = {}) => {
    const s = str(v, path, { max: 300 });
    if (!s) return '';
    if (allowRemote && /^https:\/\//i.test(s)) { url(s, path); return s; }
    if (!LOCAL_ASSET.test(s) || s.includes('..')) { err(path, 'invalidPath'); return s; }
    if (pdf && !/\.pdf$/i.test(s)) err(path, 'invalidPath');
    if (!pdf && !allowPdf && /\.pdf$/i.test(s)) err(path, 'invalidPath');
    return s;
  };
  const image = (v, path, field = {}) => {
    if (v != null && !isObj(v)) { err(path, 'invalid'); v = {}; }
    v = v || {};
    const u = assetPath(v.url, [...path, 'url'], { allowRemote: true, allowPdf: !!field.allowPdf });
    const out = { url: u, alt: { en: '', ar: '' } };
    for (const l of LANGS) out.alt[l] = str((v.alt || {})[l], [...path, 'alt', l], { max: 200, required: !!u && !field.altOptional });
    const dim = (n) => (Number.isInteger(n) && n > 0 && n < 20000 ? n : undefined);
    if (dim(v.w) && dim(v.h)) { out.w = v.w; out.h = v.h; }
    return out;
  };
  const list = (v, path, max, each) => {
    if (v != null && !Array.isArray(v)) { err(path, 'invalid'); return []; }
    v = v || [];
    if (v.length > max) { err(path, 'tooMany', { max }); v = v.slice(0, max); }
    return v.map((x, i) => each(x, [...path, i]));
  };

  const field = (f, v, path) => {
    switch (f.type) {
      case 'bi': return bi(v, path, { max: f.max, required: f.required });
      case 'bitext': return bi(v, path, { max: f.max, required: f.required, multiline: true });
      case 'text': return str(v, path, { max: f.max, required: f.required });
      case 'url': return url(v, path, f.max);
      case 'email': {
        const s = str(v, path, { max: f.max, required: f.required });
        if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) err(path, 'invalidEmail');
        return s;
      }
      case 'color': { const s = str(v, path, { max: 7 }); if (s && !/^#[0-9a-fA-F]{6}$/.test(s)) err(path, 'invalidColor'); return s; }
      case 'bool': return v === true;
      case 'path': return assetPath(v, path, { pdf: !!f.pdf });
      case 'image': return image(v, path, f);
      case 'gallery': return list(v, path, f.maxItems || 12, (x, p) => image(x, p, f)).filter((g) => g.url);
      case 'tags': return list(v, path, f.maxItems || 20, (x, p) => str(x, p, { max: f.max || 40, required: true })).filter(Boolean);
      case 'bilist': return list(v, path, f.maxItems || 20, (x, p) => bi(x, p, { max: f.max, required: true }));
      default: err(path, 'invalid'); return null;
    }
  };

  const object = (spec, v, path) => {
    if (v != null && !isObj(v)) { err(path, 'invalid'); v = {}; }
    v = v || {};
    const out = {};
    for (const f of spec.fields) out[f.key] = field(f, v[f.key], [...path, f.key]);
    return out;
  };

  if (!isObj(input)) return { ok: false, errors: [{ path: '', code: 'invalid' }] };
  const value = { version: 1 };
  for (const [name, spec] of Object.entries(section)) {
    if (spec.kind === 'object') { value[name] = object(spec, input[name], [name]); continue; }
    const seen = new Set();
    value[name] = list(input[name], [name], spec.max, (item, path) => {
      const o = object(spec, item, path);
      let id = isObj(item) && typeof item.id === 'string' && ID_RE.test(item.id) ? item.id : '';
      while (!id || seen.has(id)) id = crypto.randomBytes(4).toString('hex');
      seen.add(id);
      return { id, visible: !isObj(item) || item.visible !== false, ...o };
    });
  }
  return { ok: errors.length === 0, errors, value };
}

module.exports = { validateContent };
