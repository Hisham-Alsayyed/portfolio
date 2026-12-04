/* Schema-driven bilingual form builder. Binds directly to the object it receives. */
import { t, lbl } from './i18n.js';
import { h, $$ } from './ui.js';
import { pickMedia, uploadFile } from './media.js';
import { toast } from './ui.js';
import { S } from './state.js';

let seq = 0;
const nid = () => `f${++seq}`;
const errSpan = (path) => h('small', { class: 'field__err', role: 'alert', 'data-err': path });

const emptyImg = () => ({ url: '', alt: { en: '', ar: '' } });

export function defaultFor(f) {
  switch (f.type) {
    case 'bi': case 'bitext': return { en: '', ar: '' };
    case 'bool': return false;
    case 'tags': case 'gallery': case 'bilist': return [];
    case 'image': return emptyImg();
    default: return '';
  }
}

export function buildForm(fields, obj, { onChange }) {
  const root = h('div', { class: 'form-grid' });
  const change = () => onChange && onChange();

  /* ----- single text input / textarea ----- */
  const control = ({ multiline, type = 'text', value, path, dir, lang, max, onInput }) => {
    const id = nid();
    const el = multiline ? h('textarea', { id, rows: '4', 'data-path': path }) : h('input', { id, type, 'data-path': path });
    el.value = value || '';
    if (dir) el.dir = dir;
    if (lang) el.lang = lang;
    if (max) el.maxLength = Math.max(max * 2, max + 50);
    el.addEventListener('input', () => { onInput(el.value); change(); });
    return el;
  };

  const biField = (f, multiline) => {
    const v = obj[f.key] || (obj[f.key] = { en: '', ar: '' });
    const col = (l) => {
      const c = control({ multiline, value: v[l], path: `${f.key}.${l}`, dir: l === 'ar' ? 'rtl' : 'ltr', lang: l, max: f.max, onInput: (x) => { v[l] = x; } });
      return h('div', { class: 'field' }, h('label', { for: c.id }, t(`field.${l}`)), c, errSpan(`${f.key}.${l}`));
    };
    return h('fieldset', { class: 'fs' }, h('legend', null, lbl(f.label), f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null), h('div', { class: 'bi' }, col('en'), col('ar')));
  };

  /* ----- bilingual value chosen from the categories already used in the list (or a new one) ----- */
  const choiceField = (f) => {
    const v = obj[f.key] || (obj[f.key] = { en: '', ar: '' });
    const [sec, key] = f.choiceFrom.split('.');
    const norm = (c) => String((c && (c.en || c.ar)) || '').trim().toLowerCase();
    const opts = [], seen = new Set();
    for (const it of (S.draft && S.draft[sec]) || []) { const c = it[key]; const k = norm(c); if (k && !seen.has(k)) { seen.add(k); opts.push({ en: c.en || '', ar: c.ar || '' }); } }
    const id = nid(), NEW = '__new__';
    const sel = h('select', { id }), box = h('div');
    const idx = opts.findIndex((o) => norm(o) === norm(v));
    sel.append(...opts.map((o, i) => h('option', { value: String(i) }, `${o.en}${o.ar ? ' / ' + o.ar : ''}`)), h('option', { value: NEW }, `+ ${lbl({ en: 'New category…', ar: 'فئة جديدة…' })}`));
    const showNew = () => { box.replaceChildren(biField({ ...f, label: { en: 'New category name', ar: 'اسم الفئة الجديدة' } }, false)); };
    sel.value = idx >= 0 ? String(idx) : NEW;
    if (idx < 0) { if (norm(v)) showNew(); else { v.en = opts[0] ? opts[0].en : ''; v.ar = opts[0] ? opts[0].ar : ''; if (opts[0]) sel.value = '0'; else showNew(); } }
    sel.addEventListener('change', () => {
      if (sel.value === NEW) { v.en = ''; v.ar = ''; showNew(); box.querySelector('input').focus(); }
      else { v.en = opts[Number(sel.value)].en; v.ar = opts[Number(sel.value)].ar; box.replaceChildren(); }
      change();
    });
    return h('div', { class: 'field' }, h('label', { for: id }, lbl(f.label), f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null), sel, box, errSpan(`${f.key}.en`), errSpan(`${f.key}.ar`));
  };

  const simple = (f, type) => {
    const c = f.options ? h('select', { id: nid(), 'data-path': f.key }, ...f.options.map((o) => h('option', { value: o.value }, lbl(o.label)))) : control({ type, value: obj[f.key], path: f.key, max: f.max, onInput: (x) => { obj[f.key] = x; } });
    if (f.options) {
      if (!f.options.some((o) => o.value === (obj[f.key] || ''))) c.append(h('option', { value: obj[f.key] }, obj[f.key]));
      c.value = obj[f.key] || '';
      c.addEventListener('change', () => { obj[f.key] = c.value; change(); });
    }
    if (type === 'url' || type === 'email') c.dir = 'ltr';
    return h('div', { class: 'field' }, h('label', { for: c.id }, lbl(f.label), f.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null), c, errSpan(f.key));
  };

  const boolField = (f) => {
    const id = nid();
    const cb = h('input', { type: 'checkbox', id, role: 'switch', checked: !!obj[f.key] });
    cb.addEventListener('change', () => { obj[f.key] = cb.checked; change(); });
    return h('div', { class: 'field field--switch' }, cb, h('label', { for: id }, lbl(f.label)));
  };

  /* ----- color: native picker + hex text, empty = design default ----- */
  const colorField = (f) => {
    const id = nid();
    const text = h('input', { id, type: 'text', maxlength: '7', placeholder: '#rrggbb', dir: 'ltr', 'data-path': f.key, value: obj[f.key] || '' });
    const pick = h('input', { type: 'color', 'aria-label': lbl(f.label), value: /^#[0-9a-f]{6}$/i.test(obj[f.key]) ? obj[f.key] : '#759d39' });
    text.addEventListener('input', () => { obj[f.key] = text.value.trim(); if (/^#[0-9a-f]{6}$/i.test(obj[f.key])) pick.value = obj[f.key]; change(); });
    pick.addEventListener('input', () => { obj[f.key] = pick.value; text.value = pick.value; change(); });
    return h('div', { class: 'field' }, h('label', { for: id }, lbl(f.label)), h('div', { class: 'colorrow' }, pick, text,
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => { obj[f.key] = ''; text.value = ''; change(); } }, t('reset'))), errSpan(f.key));
  };

  /* ----- tags ----- */
  const tagsField = (f) => {
    const list = obj[f.key] || (obj[f.key] = []);
    const chips = h('ul', { class: 'tags', 'aria-label': lbl(f.label) });
    const id = nid();
    const draw = () => chips.replaceChildren(...list.map((tag, i) => h('li', { class: 'chip' }, tag,
      h('button', { type: 'button', class: 'chip__x', 'aria-label': `${t('remove')} ${tag}`, onclick: () => { list.splice(i, 1); draw(); change(); } }, '×'))));
    const input = h('input', { id, type: 'text', placeholder: t('field.addTag'), maxlength: String(f.max || 40), 'data-path': f.key });
    const add = () => { const v = input.value.replace(/,/g, '').trim(); if (v && !list.includes(v) && list.length < (f.maxItems || 20)) { list.push(v); draw(); change(); } input.value = ''; };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
      else if (e.key === 'Backspace' && !input.value && list.length) { list.pop(); draw(); change(); }
    });
    input.addEventListener('blur', add);
    draw();
    return h('div', { class: 'field' }, h('label', { for: id }, lbl(f.label)), chips, input, errSpan(f.key));
  };

  /* ----- repeatable bilingual bullet list ----- */
  const bilistField = (f) => {
    const list = obj[f.key] || (obj[f.key] = []);
    const box = h('div', { class: 'rows' });
    const draw = () => {
      box.replaceChildren(...list.map((row, i) => {
        const mk = (l) => { const c = control({ value: row[l], path: `${f.key}.${i}.${l}`, dir: l === 'ar' ? 'rtl' : 'ltr', lang: l, max: f.max, onInput: (x) => { row[l] = x; } }); c.setAttribute('aria-label', `${lbl(f.label)} ${i + 1} (${t(`field.${l}`)})`); return h('div', { class: 'field' }, c, errSpan(`${f.key}.${i}.${l}`)); };
        const move = (d) => { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; draw(); change(); box.children[j].querySelector(d < 0 ? '.js-up' : '.js-down').focus(); };
        return h('div', { class: 'row' }, h('div', { class: 'bi' }, mk('en'), mk('ar')),
          h('div', { class: 'row__btns' },
            h('button', { type: 'button', class: 'icon-btn js-up', 'aria-label': t('list.moveUp'), disabled: i === 0, onclick: () => move(-1) }, '↑'),
            h('button', { type: 'button', class: 'icon-btn js-down', 'aria-label': t('list.moveDown'), disabled: i === list.length - 1, onclick: () => move(1) }, '↓'),
            h('button', { type: 'button', class: 'icon-btn icon-btn--danger', 'aria-label': t('remove'), onclick: () => { list.splice(i, 1); draw(); change(); } }, '×')));
      }));
    };
    draw();
    return h('fieldset', { class: 'fs' }, h('legend', null, lbl(f.label)), box, errSpan(f.key),
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => { if (list.length < (f.maxItems || 20)) { list.push({ en: '', ar: '' }); draw(); change(); box.lastElementChild.querySelector('input').focus(); } } }, `+ ${t('field.addRow')}`));
  };

  /* ----- image (url + required alt text EN/AR) ----- */
  const imageControl = (f, im, path, onRemove) => {
    const kind = f.allowPdf ? 'any' : 'image';
    const wrap = h('div', { class: 'imgfield' });
    const draw = () => {
      const isPdf = /\.pdf$/i.test(im.url || '');
      const thumb = h('div', { class: 'imgfield__thumb' }, im.url
        ? (isPdf ? h('span', { class: 'tile__pdf' }, 'PDF') : (() => { const i = h('img', { src: `../${im.url}`, alt: '' }); i.addEventListener('error', () => i.replaceWith(h('span', { class: 'muted' }, '!')), { once: true }); return i; })())
        : h('span', { class: 'muted' }, t('img.none')));
      const set = (r) => { im.url = r.url; if (r.w && r.h) { im.w = r.w; im.h = r.h; } else { delete im.w; delete im.h; } draw(); change(); };
      const fileIn = h('input', { type: 'file', class: 'sr-only', tabindex: '-1', accept: f.allowPdf ? 'image/*,application/pdf' : 'image/*' });
      fileIn.addEventListener('change', async () => { const file = fileIn.files[0]; fileIn.value = ''; if (!file) return; try { set(await uploadFile(file, kind)); toast(t('media.uploaded'), 'success'); } catch (e) { toast(e.message, 'error'); } });
      const btns = h('div', { class: 'imgfield__btns' },
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: async () => { const r = await pickMedia({ kind }); if (r) set(r); } }, t('img.choose')),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => fileIn.click() }, t('img.upload')), fileIn,
        im.url || onRemove ? h('button', { type: 'button', class: 'btn btn--ghost btn--sm btn--danger-text', onclick: () => { if (onRemove) onRemove(); else { im.url = ''; delete im.w; delete im.h; draw(); change(); } } }, t('remove')) : null);
      const alt = !im.url ? null : h('div', { class: 'bi' }, ...['en', 'ar'].map((l) => {
        const c = control({ value: (im.alt || (im.alt = { en: '', ar: '' }))[l], path: `${path}.alt.${l}`, dir: l === 'ar' ? 'rtl' : 'ltr', lang: l, max: 200, onInput: (x) => { im.alt[l] = x; } });
        return h('div', { class: 'field' }, h('label', { for: c.id }, `${t('field.alt')} (${t(`field.${l}`)})${f.altOptional ? '' : ' *'}`), c, errSpan(`${path}.alt.${l}`));
      }));
      wrap.replaceChildren(h('div', { class: 'imgfield__row' }, thumb, h('div', { class: 'imgfield__side' }, btns, errSpan(`${path}.url`))), alt, im.url && !f.altOptional ? h('small', { class: 'hint' }, t('img.altRequired')) : null);
    };
    draw();
    return wrap;
  };
  const imageField = (f) => h('fieldset', { class: 'fs' }, h('legend', null, lbl(f.label)), imageControl(f, obj[f.key] || (obj[f.key] = emptyImg()), f.key));

  const galleryField = (f) => {
    const list = obj[f.key] || (obj[f.key] = []);
    const box = h('div', { class: 'rows' });
    const draw = () => box.replaceChildren(...list.map((im, i) => h('div', { class: 'row row--img' }, imageControl(f, im, `${f.key}.${i}`, () => { list.splice(i, 1); draw(); change(); }))));
    draw();
    return h('fieldset', { class: 'fs' }, h('legend', null, lbl(f.label)), box, errSpan(f.key),
      h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => { if (list.length < (f.maxItems || 12)) { list.push(emptyImg()); draw(); change(); } } }, `+ ${t('field.addImage')}`));
  };

  /* ----- CV / generic file path ----- */
  const pathField = (f) => {
    const box = h('div', { class: 'field' });
    const draw = () => {
      const fileIn = h('input', { type: 'file', class: 'sr-only', tabindex: '-1', accept: 'application/pdf' });
      fileIn.addEventListener('change', async () => { const file = fileIn.files[0]; fileIn.value = ''; if (!file) return; try { const r = await uploadFile(file, 'pdf'); obj[f.key] = r.url; draw(); change(); toast(t('media.uploaded'), 'success'); } catch (e) { toast(e.message, 'error'); } });
      const cur = obj[f.key];
      box.replaceChildren(h('span', { class: 'label' }, lbl(f.label)),
        h('p', { class: 'muted' }, `${t('profile.cvCurrent')}: `, cur ? h('a', { href: `../${cur}`, target: '_blank', rel: 'noopener' }, cur) : '—'),
        h('div', { class: 'imgfield__btns' },
          h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => fileIn.click() }, t('profile.cvUpload')), fileIn,
          h('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: async () => { const r = await pickMedia({ kind: 'pdf' }); if (r) { obj[f.key] = r.url; draw(); change(); } } }, t('img.choose'))),
        errSpan(f.key));
    };
    draw();
    return box;
  };

  for (const f of fields) {
    root.append(({
      bi: () => (f.choiceFrom ? choiceField(f) : biField(f, false)), bitext: () => biField(f, true), text: () => simple(f, 'text'), url: () => simple(f, 'url'), color: () => colorField(f), email: () => simple(f, 'email'),
      bool: () => boolField(f), tags: () => tagsField(f), bilist: () => bilistField(f), image: () => imageField(f), gallery: () => galleryField(f), path: () => pathField(f)
    }[f.type])());
  }

  /** errs: [{path (relative to this form), code, max}] — returns number of errors that found no field */
  function setErrors(errs) {
    $$('.field__err', root).forEach((s) => { s.textContent = ''; });
    $$('[aria-invalid]', root).forEach((c) => c.removeAttribute('aria-invalid'));
    let lost = 0, first = null;
    for (const e of errs) {
      let p = e.path, span = null;
      while (p) { span = root.querySelector(`[data-err="${CSS.escape(p)}"]`); if (span) break; p = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : ''; }
      if (!span) { lost++; continue; }
      span.textContent = t(`err.${e.code}`, { max: e.max });
      const ctl = root.querySelector(`[data-path="${CSS.escape(e.path)}"]`) || span.closest('.field')?.querySelector('input,textarea');
      if (ctl) { ctl.setAttribute('aria-invalid', 'true'); first = first || ctl; }
    }
    return { lost, first };
  }
  return { el: root, setErrors };
}
