/* Media library, upload helpers and the image picker dialog */
import { api, ApiError } from './api.js';
import { t } from './i18n.js';
import { S, mutate } from './state.js';
import { h, $, toast, showDialog, confirmDialog, fmtBytes, fmtDate } from './ui.js';

const IMG_EXT = /\.(jpe?g|png|webp|svg)$/i;
const MAX_IMG = 3 * 1024 * 1024, MAX_PDF = 5 * 1024 * 1024;

export function uploadError(e) {
  if (e instanceof ApiError) return e.status === 0 ? t('up.network') : t(`up.${e.data.error}`) !== `up.${e.data.error}` ? t(`up.${e.data.error}`) : t('up.uploadFailed');
  return t('up.uploadFailed');
}

/** Uploads one file; kind: 'image' | 'pdf' | 'any'. Throws a user-readable Error. */
export async function uploadFile(file, kind = 'image') {
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (isPdf && kind === 'image') throw new Error(t('up.unsupportedType'));
  if (!isPdf && kind === 'pdf') throw new Error(t('up.pdfOnly'));
  if (!isPdf && !IMG_EXT.test(file.name) && !/^image\//.test(file.type)) throw new Error(t('up.unsupportedType'));
  if (file.size > (isPdf ? MAX_PDF : MAX_IMG)) throw new Error(t('up.tooLarge'));
  const form = new FormData(); form.append('file', file);
  try { return await api('/upload', { method: 'POST', form }); } catch (e) { throw new Error(uploadError(e)); }
}

/* ---------- where a file is used (draft) ---------- */
export function usagePaths(url) {
  const out = [];
  (function walk(v, path) {
    if (v === url) out.push(path);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}.${i}`));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, path ? `${path}.${k}` : k));
  })(S.draft, '');
  return out;
}
export function replaceUsage(oldUrl, nu) {
  let n = 0;
  mutate((d) => {
    (function walk(v) {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          if (x === oldUrl) {
            v[k] = nu.url; n++;
            if (k === 'url') { if (nu.w && nu.h) { v.w = nu.w; v.h = nu.h; } else { delete v.w; delete v.h; } }
          } else walk(x);
        }
      }
    })(d);
  });
  return n;
}

/* ---------- drop zone (drag & drop, file picker, paste) ---------- */
export function dropZone({ kind = 'image', multiple = true, onFiles }) {
  const input = h('input', { type: 'file', class: 'sr-only', multiple, accept: kind === 'pdf' ? 'application/pdf' : kind === 'any' ? 'image/*,application/pdf' : 'image/*', tabindex: '-1' });
  const browse = h('button', { type: 'button', class: 'link-btn', onclick: () => input.click() }, t('media.browse'));
  const zone = h('div', { class: 'dropzone', tabindex: '0' }, h('p', null, t('media.drop'), ' ', browse), h('small', { class: 'hint' }, t('media.limits')), input);
  const take = (files) => { const l = [...files]; if (l.length) onFiles(multiple ? l : l.slice(0, 1)); };
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-over'); }));
  zone.addEventListener('drop', (e) => take(e.dataTransfer.files));
  zone.addEventListener('paste', (e) => take([...(e.clipboardData?.files || [])]));
  zone.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === zone) { e.preventDefault(); input.click(); } });
  return zone;
}
/** Paste an image anywhere on the media page / picker */
export function bindPaste(scope, handler) {
  const fn = (e) => { const files = [...(e.clipboardData?.files || [])]; if (files.length) { e.preventDefault(); handler(files); } };
  scope.addEventListener('paste', fn);
  return () => scope.removeEventListener('paste', fn);
}

async function uploadMany(files, kind, after) {
  for (const f of files) {
    try { toast(t('media.uploading')); const r = await uploadFile(f, kind); toast(t('media.uploaded'), 'success'); await after(r); }
    catch (e) { toast(`${f.name}: ${e.message}`, 'error'); }
  }
}

/* ---------- tile ---------- */
function preview(item) {
  if (item.type === 'pdf') return h('div', { class: 'tile__pdf', 'aria-hidden': 'true' }, 'PDF');
  const img = h('img', { src: `../${item.url}`, alt: '', loading: 'lazy' });
  if (item.w && item.h) { img.width = item.w; img.height = item.h; }
  return img;
}

/* ---------- picker dialog: returns the chosen media item or null ---------- */
export async function pickMedia({ kind = 'image' } = {}) {
  return showDialog((close) => {
    const grid = h('div', { class: 'media-grid media-grid--pick', role: 'list' });
    const load = async () => {
      let items = [];
      try { items = await api('/media'); } catch (e) { toast(t('net.error'), 'error'); }
      items = items.filter((i) => (kind === 'pdf' ? i.type === 'pdf' : kind === 'image' ? i.type !== 'pdf' : true));
      grid.replaceChildren(...(items.length ? items.map((i) => h('button', { type: 'button', class: 'tile tile--btn', role: 'listitem', onclick: () => close(i), 'aria-label': i.file }, h('div', { class: 'tile__thumb' }, preview(i)), h('span', { class: 'tile__name' }, i.file))) : [h('p', { class: 'muted' }, t('media.empty'))]));
    };
    load();
    const zone = dropZone({ kind, multiple: false, onFiles: (files) => uploadMany(files, kind, (r) => close(r)) });
    return h('div', { class: 'dialog__body' }, h('h2', null, t('media.pick')), zone, grid,
      h('div', { class: 'dialog__actions' }, h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => close(null) }, t('cancel'))));
  }, { wide: true });
}

/* ---------- media library page ---------- */
export async function renderMedia(root) {
  const grid = h('div', { class: 'media-grid', role: 'list' });
  const draw = async () => {
    let items = [];
    try { items = await api('/media'); } catch (e) { toast(t('net.error'), 'error'); }
    grid.replaceChildren(...(items.length ? items.map(tile) : [h('p', { class: 'muted' }, t('media.empty'))]));
  };

  function tile(i) {
    const used = usagePaths(i.url).length;
    const copy = h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: async () => {
      const abs = new URL(`../${i.url}`, location.href).href;
      try { await navigator.clipboard.writeText(abs); toast(t('copied'), 'success'); } catch (e) { window.prompt(t('copyUrl'), abs); }
    } }, t('copyUrl'));
    const rep = h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => replaceFlow(i) }, t('replace'));
    const del = h('button', { type: 'button', class: 'btn btn--ghost btn--sm btn--danger-text', onclick: () => deleteFlow(i, used) }, t('delete'));
    return h('div', { class: 'tile', role: 'listitem' },
      h('div', { class: 'tile__thumb' }, preview(i)),
      h('div', { class: 'tile__meta' }, h('span', { class: 'tile__name', title: i.file }, i.file),
        h('small', { class: 'muted' }, `${fmtBytes(i.size)}${i.w ? ` · ${i.w}×${i.h}` : ''} · ${fmtDate(i.time)}`),
        h('small', { class: used ? 'chip chip--ok' : 'chip' }, used ? t('media.usedIn', { n: used }) : t('media.unused'))),
      h('div', { class: 'tile__actions' }, copy, rep, del));
  }

  async function deleteFlow(i, used) {
    const ok = await confirmDialog({ title: t('media.deleteQ'), message: used ? t('media.inUse') : i.file, confirmLabel: t('delete'), danger: true });
    if (!ok) return;
    try { await api(`/upload/${i.file}?force=1`, { method: 'DELETE' }); toast(t('media.deleted'), 'success'); draw(); } catch (e) { toast(e.status === 0 ? t('net.error') : t('srv.error'), 'error'); }
  }
  async function replaceFlow(i) {
    const kind = i.type === 'pdf' ? 'pdf' : 'image';
    const pick = await showDialog((close) => {
      const zone = dropZone({ kind, multiple: false, onFiles: (files) => close(files[0]) });
      return h('div', { class: 'dialog__body' }, h('h2', null, t('media.replacePick')), zone, h('div', { class: 'dialog__actions' }, h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => close(null) }, t('cancel'))));
    });
    if (!pick) return;
    try {
      const r = await uploadFile(pick, kind);
      const n = replaceUsage(i.url, r);
      toast(t('media.replaced', { n }), 'success');
      await api(`/upload/${i.file}`, { method: 'DELETE' }).catch(() => {});   // kept if the published site still uses it
      draw();
    } catch (e) { toast(e.message, 'error'); }
  }

  const zone = dropZone({ kind: 'any', onFiles: (files) => uploadMany(files, 'any', draw) });
  root.append(zone, grid);
  const unbind = bindPaste(document, (files) => uploadMany(files, 'any', draw));
  await draw();
  return unbind;
}
