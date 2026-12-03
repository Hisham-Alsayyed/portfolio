/* Client-side validation mirroring server/validate.js (the server stays the authority). */
const LANGS = ['en', 'ar'];
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const LOCAL_ASSET = /^assets\/[\w./-]+$/;

const urlOk = (s) => { try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch (e) { return false; } };

export function checkFields(fields, obj, base = []) {
  const errs = [];
  const err = (path, code, extra) => errs.push({ path: [...base, ...path].join('.'), code, ...extra });
  const str = (v, path, { max = 200, required = false } = {}) => {
    const s = typeof v === 'string' ? v.trim() : '';
    if (required && !s) err(path, 'required');
    if (s.length > max) err(path, 'tooLong', { max });
    return s;
  };
  const image = (v, path, f) => {
    v = v || {};
    const u = (v.url || '').trim();
    if (u && !(LOCAL_ASSET.test(u) && !u.includes('..')) && !/^https:\/\//i.test(u)) err([...path, 'url'], 'invalidPath');
    for (const l of LANGS) str((v.alt || {})[l], [...path, 'alt', l], { max: 200, required: !!u && !f.altOptional });
  };
  for (const f of fields) {
    const v = (obj || {})[f.key], p = [f.key];
    switch (f.type) {
      case 'bi': case 'bitext': for (const l of LANGS) str((v || {})[l], [...p, l], { max: f.max, required: f.required }); break;
      case 'text': str(v, p, { max: f.max, required: f.required }); break;
      case 'url': { const s = str(v, p, { max: f.max }); if (s && !urlOk(s)) err(p, 'invalidUrl'); break; }
      case 'email': { const s = str(v, p, { max: f.max, required: f.required }); if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) err(p, 'invalidEmail'); break; }
      case 'color': { const s = str(v, p, { max: 7 }); if (s && !/^#[0-9a-fA-F]{6}$/.test(s)) err(p, 'invalidColor'); break; }
      case 'path': { const s = str(v, p, { max: 300 }); if (s && (!LOCAL_ASSET.test(s) || (f.pdf && !/\.pdf$/i.test(s)))) err(p, 'invalidPath'); break; }
      case 'image': image(v, p, f); break;
      case 'gallery': (v || []).forEach((g, i) => image(g, [...p, i], f)); if ((v || []).length > (f.maxItems || 12)) err(p, 'tooMany', { max: f.maxItems || 12 }); break;
      case 'tags': (v || []).forEach((x, i) => str(x, [...p, i], { max: f.max || 40, required: true })); if ((v || []).length > (f.maxItems || 20)) err(p, 'tooMany', { max: f.maxItems || 20 }); break;
      case 'bilist': (v || []).forEach((x, i) => { for (const l of LANGS) str((x || {})[l], [...p, i, l], { max: f.max, required: true }); }); break;
      default: break;
    }
  }
  return errs;
}

/** Validates the entire draft; returns [{path, code, max?}] with paths like "projects.0.title.en". */
export function checkAll(schema, content) {
  const errs = [];
  for (const [name, spec] of Object.entries(schema.section)) {
    if (spec.kind === 'object') errs.push(...checkFields(spec.fields, content[name] || {}, [name]));
    else (content[name] || []).forEach((item, i) => errs.push(...checkFields(spec.fields, item, [name, i])));
  }
  return errs;
}

export { isObj };
