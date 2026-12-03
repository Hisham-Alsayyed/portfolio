'use strict';
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const cfg = require('./config');
sharp.cache(false);   // do not keep file handles open (EBUSY on delete on Windows)

const FILE_RE = /^[a-f0-9]{16}\.(webp|svg|pdf)$/;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: cfg.maxPdfBytes, files: 1 } }).single('file');

/* ---- real type detection by magic bytes (never trust extension / client MIME) ---- */
function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('latin1', 0, 5) === '%PDF-') return 'pdf';
  const head = buf.toString('utf8', 0, 2048).replace(/^\uFEFF/, '').trimStart();
  if (/^(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return 'svg';
  return null;
}

/* ---- SVG sanitizer: strip active content, then re-verify; reject if anything dangerous remains ---- */
function sanitizeSvg(text) {
  if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(text)) return null;
  let s = text
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|foreignObject|iframe|embed|object|audio|video|animate|set|handler|listener)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|foreignObject|iframe|embed|object|audio|video|animate|set|handler|listener)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(xlink:)?href\s*=\s*("([^"]*)"|'([^']*)')/gi, (m, p, q, a, b) => {
      const v = (a ?? b ?? '').trim();
      return v.startsWith('#') || /^data:image\/(png|jpeg|webp|gif);base64,/i.test(v) ? m : '';
    })
    .replace(/url\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none')
    .replace(/@import[^;]*;?/gi, '');
  if (/<script|javascript:|vbscript:|\son[a-z]+\s*=|<foreignObject|expression\s*\(|<!ENTITY/i.test(s)) return null;
  if (!/<svg[\s>]/i.test(s)) return null;
  return s.trim();
}
function svgSize(s) {
  const tag = (s.match(/<svg\b[^>]*>/i) || [''])[0];
  const vb = tag.match(/viewBox\s*=\s*["']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/i);
  if (vb) return { w: Math.round(+vb[1]), h: Math.round(+vb[2]) };
  const w = tag.match(/\swidth\s*=\s*["']([\d.]+)/i), h = tag.match(/\sheight\s*=\s*["']([\d.]+)/i);
  return w && h ? { w: Math.round(+w[1]), h: Math.round(+h[1]) } : {};
}

const rid = () => crypto.randomBytes(8).toString('hex');
const fail = (res, status, error) => res.status(status).json({ error });

function handleUpload(req, res) {
  upload(req, res, async (err) => {
    try {
      if (err) return fail(res, err.code === 'LIMIT_FILE_SIZE' ? 413 : 400, err.code === 'LIMIT_FILE_SIZE' ? 'tooLarge' : 'uploadFailed');
      if (!req.file) return fail(res, 400, 'noFile');
      const buf = req.file.buffer, type = sniff(buf);
      if (!type) return fail(res, 415, 'unsupportedType');
      await fs.mkdir(cfg.uploadDir, { recursive: true });

      if (type === 'pdf') {
        if (buf.length > cfg.maxPdfBytes) return fail(res, 413, 'tooLarge');
        if (/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(buf.toString('latin1'))) return fail(res, 422, 'unsafeFile');
        const name = `${rid()}.pdf`;
        await fs.writeFile(path.join(cfg.uploadDir, name), buf);
        return res.json({ url: `assets/uploads/${name}`, file: name, type: 'pdf', size: buf.length });
      }
      if (buf.length > cfg.maxImageBytes) return fail(res, 413, 'tooLarge');

      if (type === 'svg') {
        const clean = sanitizeSvg(buf.toString('utf8'));
        if (!clean) return fail(res, 422, 'unsafeFile');
        const name = `${rid()}.svg`;
        await fs.writeFile(path.join(cfg.uploadDir, name), clean, 'utf8');
        return res.json({ url: `assets/uploads/${name}`, file: name, type: 'svg', size: Buffer.byteLength(clean), ...svgSize(clean) });
      }

      // raster: re-encode to webp (strips metadata, validates that it is a real image), max 1600px
      let out;
      try {
        out = await sharp(buf, { limitInputPixels: 50e6 }).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      } catch (e) { return fail(res, 422, 'invalidImage'); }
      const name = `${rid()}.webp`;
      await fs.writeFile(path.join(cfg.uploadDir, name), out.data);
      res.json({ url: `assets/uploads/${name}`, file: name, type: 'image', size: out.data.length, w: out.info.width, h: out.info.height });
    } catch (e) { console.error('upload error', e); fail(res, 500, 'serverError'); }
  });
}

const dimCache = new Map();
async function listMedia() {
  await fs.mkdir(cfg.uploadDir, { recursive: true });
  const names = (await fs.readdir(cfg.uploadDir)).filter((n) => FILE_RE.test(n));
  const items = await Promise.all(names.map(async (file) => {
    const p = path.join(cfg.uploadDir, file), st = await fs.stat(p), key = `${file}:${st.mtimeMs}`;
    const ext = path.extname(file).slice(1);
    const item = { file, url: `assets/uploads/${file}`, type: ext === 'pdf' ? 'pdf' : ext === 'svg' ? 'svg' : 'image', size: st.size, time: st.mtime };
    if (!dimCache.has(key)) {
      let d = {};
      try {
        if (ext === 'webp') { const m = await sharp(p).metadata(); d = { w: m.width, h: m.height }; }
        else if (ext === 'svg') d = svgSize(await fs.readFile(p, 'utf8'));
      } catch (e) { /* ignore */ }
      dimCache.set(key, d);
    }
    return { ...item, ...dimCache.get(key) };
  }));
  return items.sort((a, b) => b.time - a.time);
}

async function removeFile(req, res, usedIn) {
  const file = req.params.file;
  if (!FILE_RE.test(file)) return fail(res, 400, 'invalidName');
  const target = path.resolve(cfg.uploadDir, file);
  if (path.dirname(target) !== path.resolve(cfg.uploadDir)) return fail(res, 400, 'invalidName');
  if (req.query.force !== '1' && (await usedIn(`assets/uploads/${file}`))) return res.status(409).json({ error: 'inUse' });
  try { await fs.unlink(target); } catch (e) { if (e.code === 'ENOENT') return fail(res, 404, 'notFound'); throw e; }
  res.json({ ok: true });
}

module.exports = { handleUpload, listMedia, removeFile, sanitizeSvg, sniff };
