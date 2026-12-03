/* Dashboard pages: overview, list, item form, profile & site, settings */
import { api, ApiError, setCsrf } from './api.js';
import { t, lbl } from './i18n.js';
import { S, clone, mutate, touch, isDirty, load, setPublished } from './state.js';
import { checkFields, checkAll } from './check.js';
import { buildForm, defaultFor } from './form.js';
import { h, toast, confirmDialog, fmtDate, uid, field, $ } from './ui.js';

export const LIST_SECTIONS = ['socials', 'skills', 'projects', 'certificates', 'education', 'experience'];
export const OBJECT_SECTIONS = ['profile', 'facts', 'contact', 'cv', 'site'];
export const go = (hash) => { location.hash = hash; };
const backLink = (name) => h('a', { class: 'btn btn--ghost btn--sm', href: `#/${name}` }, `← ${t('back')}`);
const titleOf = (spec, item) => lbl(item[spec.titleKey]) || (item[spec.titleKey] && item[spec.titleKey].en) || '—';
export const announce = (msg) => { const a = $('#announcer'); if (a) { a.textContent = ''; setTimeout(() => { a.textContent = msg; }, 30); } };

/* ---------------- overview ---------------- */
export function overviewView(root, lastSaved) {
  const dirty = isDirty();
  root.append(
    h('h1', null, t('nav.overview')),
    h('p', { class: dirty ? 'notice' : 'muted' }, dirty ? t('ov.unsaved') : t('ov.clean')),
    h('p', { class: 'muted' }, `${t('ov.lastSaved')}: ${lastSaved ? fmtDate(lastSaved) : t('ov.never')}`),
    h('div', { class: 'stat-grid' }, ...LIST_SECTIONS.map((n) => {
      const spec = S.schema.section[n], items = S.draft[n];
      return h('a', { class: 'stat-card', href: `#/${n}` },
        h('strong', null, String(items.length)), h('span', null, lbl(spec.label)),
        h('small', { class: 'muted' }, `${items.filter((i) => i.visible !== false).length} ${t('ov.visible')}`));
    })),
    h('h2', null, t('ov.quick')),
    h('div', { class: 'quick' }, ...['projects', 'certificates', 'skills', 'socials'].map((n) =>
      h('a', { class: 'btn btn--ghost btn--sm', href: `#/${n}/new` }, `+ ${t('add')} ${lbl(S.schema.section[n].itemLabel)}`))));
}

/* ---------------- list ---------------- */
export function listView(root, name) {
  const spec = S.schema.section[name];
  const ul = h('ul', { class: 'cards', 'aria-label': lbl(spec.label) });
  let dragFrom = null;

  const move = (from, to, focusSel) => {
    const total = S.draft[name].length;
    if (to < 0 || to >= total || from === to) return;
    mutate((d) => { const [x] = d[name].splice(from, 1); d[name].splice(to, 0, x); });
    draw();
    announce(t('list.moved', { n: to + 1, total }));
    const li = ul.children[to];
    let target = li && li.querySelector(focusSel);
    if (target && target.disabled) target = li.querySelector(focusSel === '.js-up' ? '.js-down' : '.js-up');
    if (target) target.focus();
  };

  function row(item, i) {
    const items = S.draft[name];
    const img = spec.imageKey && item[spec.imageKey] && item[spec.imageKey].url;
    const thumb = h('div', { class: 'row-card__thumb', 'aria-hidden': 'true' }, img && !/\.pdf$/i.test(img) ? h('img', { src: `../${img}`, alt: '', loading: 'lazy' }) : (name === 'skills' ? (item.icon || '·') : String(i + 1)));
    const vis = h('input', { type: 'checkbox', role: 'switch', checked: item.visible !== false, 'aria-label': `${t('list.toggle')}: ${titleOf(spec, item)}` });
    vis.addEventListener('change', () => { mutate((d) => { d[name][i].visible = vis.checked; }); draw(); });
    const li = h('li', { class: `row-card${item.visible === false ? ' is-hidden' : ''}`, draggable: 'true' },
      h('span', { class: 'drag', title: t('list.drag'), 'aria-hidden': 'true' }, '⋮⋮'), thumb,
      h('div', { class: 'row-card__info' },
        h('strong', null, titleOf(spec, item)),
        spec.subKey ? h('span', { class: 'muted' }, lbl(item[spec.subKey])) : null,
        h('span', { class: 'row-card__chips' },
          spec.yearKey && item[spec.yearKey] ? h('span', { class: 'chip', dir: 'ltr' }, item[spec.yearKey]) : null,
          
          h('span', { class: `chip ${item.visible === false ? 'chip--warn' : 'chip--ok'}` }, item.visible === false ? t('list.hidden') : t('list.published')))),
      h('div', { class: 'row-card__actions' },
        h('label', { class: 'switch' }, vis, h('span', { class: 'sr-only' }, t('list.toggle'))),
        h('button', { type: 'button', class: 'icon-btn js-up', 'aria-label': `${t('list.moveUp')}: ${titleOf(spec, item)}`, disabled: i === 0, onclick: () => move(i, i - 1, '.js-up') }, '↑'),
        h('button', { type: 'button', class: 'icon-btn js-down', 'aria-label': `${t('list.moveDown')}: ${titleOf(spec, item)}`, disabled: i === items.length - 1, onclick: () => move(i, i + 1, '.js-down') }, '↓'),
        h('a', { class: 'btn btn--ghost btn--sm', href: `#/${name}/${encodeURIComponent(item.id)}` }, t('edit')),
        h('button', { type: 'button', class: 'btn btn--ghost btn--sm btn--danger-text', onclick: async () => {
          const ok = await confirmDialog({ title: t('list.deleteQ', { item: lbl(spec.itemLabel) }), message: `${titleOf(spec, item)} — ${t('list.deleteMsg')}`, confirmLabel: t('delete'), danger: true });
          if (ok) { mutate((d) => { d[name].splice(i, 1); }); draw(); announce(t('list.deleteQ', { item: '' })); }
        } }, t('delete'))));
    li.addEventListener('dragstart', (e) => { dragFrom = i; li.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); });
    li.addEventListener('dragend', () => { li.classList.remove('is-dragging'); dragFrom = null; ul.querySelectorAll('.is-over').forEach((n) => n.classList.remove('is-over')); });
    li.addEventListener('dragover', (e) => { if (dragFrom == null) return; e.preventDefault(); li.classList.add('is-over'); });
    li.addEventListener('dragleave', () => li.classList.remove('is-over'));
    li.addEventListener('drop', (e) => { e.preventDefault(); if (dragFrom != null) move(dragFrom, i, '.js-up'); });
    return li;
  }
  function draw() {
    const items = S.draft[name];
    ul.replaceChildren(...(items.length ? items.map(row) : [h('li', { class: 'empty' }, t('list.empty'))]));
  }
  draw();
  root.append(h('div', { class: 'page-head' }, h('h1', null, lbl(spec.label)), h('a', { class: 'btn btn--primary', href: `#/${name}/new` }, `+ ${t('add')}`)), ul);
}

/* ---------------- item form ---------------- */
export function itemView(root, name, id) {
  const spec = S.schema.section[name];
  const items = S.draft[name];
  const isNew = id === 'new';
  const idx = isNew ? -1 : items.findIndex((x) => x.id === id);
  if (!isNew && idx < 0) { root.append(h('p', null, t('list.empty')), backLink(name)); return; }

  const work = isNew ? { id: uid(), visible: true, ...Object.fromEntries(spec.fields.map((f) => [f.key, defaultFor(f)])) } : clone(items[idx]);
  const original = JSON.stringify(work);
  let attempted = !isNew;
  const form = buildForm(spec.fields, work, { onChange: () => { if (attempted) validate(); } });
  const validate = () => { const r = form.setErrors(checkFields(spec.fields, work)); return r; };
  const vis = h('input', { type: 'checkbox', role: 'switch', id: 'visSw', checked: work.visible !== false });
  vis.addEventListener('change', () => { work.visible = vis.checked; });
  const hasErr = checkFields(spec.fields, work).length > 0;
  if (!isNew && hasErr) validate();

  const save = () => {
    attempted = true;
    const errs = checkFields(spec.fields, work);
    form.setErrors(errs);
    if (errs.length) { toast(t('form.fixErrors'), 'error'); const f = root.querySelector('[aria-invalid="true"]'); if (f) f.focus(); return; }
    mutate((d) => { if (isNew) d[name].push(work); else d[name][idx] = work; });
    toast(t('form.saved'), 'success');
    go(`#/${name}`);
  };
  const cancel = async () => {
    if (JSON.stringify(work) !== original && !(await confirmDialog({ title: t('cancel'), message: t('leave.warn'), confirmLabel: t('confirm') }))) return;
    go(`#/${name}`);
  };

  root.append(
    h('div', { class: 'page-head' }, h('h1', null, isNew ? t('list.new', { item: lbl(spec.itemLabel) }) : t('list.edit', { item: titleOf(spec, work) })), backLink(name)),
    h('form', { class: 'card-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); save(); } },
      h('div', { class: 'field field--switch' }, vis, h('label', { for: 'visSw' }, t('field.visible'))),
      form.el,
      h('div', { class: 'form-actions' },
        h('button', { class: 'btn btn--primary', type: 'submit' }, t('saveItem')),
        h('button', { class: 'btn btn--ghost', type: 'button', onclick: cancel }, t('cancel')))));
}

/* ---------------- profile & site (object sections) ---------------- */
export function profileView(root) {
  root.append(h('h1', null, t('profile.title')));
  for (const name of OBJECT_SECTIONS) {
    const spec = S.schema.section[name];
    const obj = S.draft[name];
    const form = buildForm(spec.fields, obj, { onChange: () => { touch(); form.setErrors(checkFields(spec.fields, obj)); } });
    if (checkFields(spec.fields, obj).length) form.setErrors(checkFields(spec.fields, obj));
    root.append(h('section', { class: 'card-form' }, h('h2', null, t(`profile.groups.${name}`)), form.el));
  }
}

/* ---------------- settings ---------------- */
function diffContent(a, b) {
  const lines = [];
  for (const [name, spec] of Object.entries(S.schema.section)) {
    if (spec.kind === 'object') { if (JSON.stringify(a[name]) !== JSON.stringify(b[name])) lines.push(`${lbl(spec.label)}: ${t('diff.changed')}`); continue; }
    const am = new Map((a[name] || []).map((x) => [x.id, x])), bm = new Map((b[name] || []).map((x) => [x.id, x]));
    const added = [...bm.keys()].filter((k) => !am.has(k)).length, removed = [...am.keys()].filter((k) => !bm.has(k)).length;
    const changed = [...bm.keys()].filter((k) => am.has(k) && JSON.stringify(am.get(k)) !== JSON.stringify(bm.get(k))).length;
    const order = (a[name] || []).map((x) => x.id).join() !== (b[name] || []).map((x) => x.id).join() && !added && !removed;
    const parts = [added && `${added} ${t('diff.added')}`, removed && `${removed} ${t('diff.removed')}`, changed && `${changed} ${t('diff.changed')}`, order && t('diff.changed')].filter(Boolean);
    if (parts.length) lines.push(`${lbl(spec.label)}: ${parts.join(', ')}`);
  }
  return lines;
}

export async function settingsView(root) {
  /* password */
  const pw = { cur: h('input', { type: 'password', id: 'pwCur', autocomplete: 'current-password' }), nw: h('input', { type: 'password', id: 'pwNew', autocomplete: 'new-password' }), rep: h('input', { type: 'password', id: 'pwRep', autocomplete: 'new-password' }) };
  const pwErr = h('small', { class: 'field__err', role: 'alert' });
  const pwForm = h('form', { class: 'card-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); pwErr.textContent = '';
    if (pw.nw.value.length < 10) { pwErr.textContent = t('set.weak'); return; }
    if (pw.nw.value !== pw.rep.value) { pwErr.textContent = t('set.mismatch'); return; }
    try { const r = await api('/password', { method: 'POST', body: { current: pw.cur.value, next: pw.nw.value } }); setCsrf(r.csrf); toast(t('set.changed'), 'success'); pwForm.reset(); }
    catch (er) { pwErr.textContent = er.status === 401 ? t('set.wrong') : er.status === 422 ? t('set.weak') : er.status === 0 ? t('net.error') : t('srv.error'); }
  } },
  h('h2', null, t('set.password')),
  h('div', { class: 'field' }, h('label', { for: 'pwCur' }, t('set.current')), pw.cur),
  h('div', { class: 'field' }, h('label', { for: 'pwNew' }, t('set.new')), pw.nw),
  h('div', { class: 'field' }, h('label', { for: 'pwRep' }, t('set.confirm')), pw.rep), pwErr,
  h('button', { class: 'btn btn--primary', type: 'submit' }, t('save')));

  /* export / import */
  const importOut = h('div', { class: 'import-out' });
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', tabindex: '-1' });
  fileIn.addEventListener('change', async () => {
    const file = fileIn.files[0]; fileIn.value = ''; importOut.replaceChildren();
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { importOut.append(h('p', { class: 'field__err' }, t('set.importInvalid'))); return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) { importOut.append(h('p', { class: 'field__err' }, t('set.importInvalid'))); return; }
    for (const [name, spec] of Object.entries(S.schema.section)) {
      if (spec.kind === 'list') data[name] = (Array.isArray(data[name]) ? data[name] : []).map((x) => ({ ...x, id: x.id || uid(), visible: x.visible !== false }));
      else data[name] = data[name] && typeof data[name] === 'object' ? data[name] : {};
    }
    const errs = checkAll(S.schema, data);
    if (errs.length) { importOut.append(h('p', { class: 'field__err' }, `${t('set.importInvalid')} (${errs.length})`), h('ul', null, ...errs.slice(0, 8).map((e) => h('li', null, `${e.path}: ${t(`err.${e.code}`, { max: e.max })}`)))); return; }
    const lines = diffContent(S.draft, data);
    importOut.append(h('h3', null, t('set.importPreview')),
      lines.length ? h('ul', null, ...lines.map((l) => h('li', null, l))) : h('p', { class: 'muted' }, t('set.importSame')),
      lines.length ? h('button', { class: 'btn btn--primary btn--sm', type: 'button', onclick: () => { mutate((d) => { Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, data); }); importOut.replaceChildren(); toast(t('set.importDone'), 'success'); } }, t('set.importApply')) : null);
  });
  const exportBtn = h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: async () => {
    try { const c = await api('/content'); const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' })), download: 'content.json' }); document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(a.href); }
    catch (e) { toast(t('net.error'), 'error'); }
  } }, t('set.exportBtn'));

  /* backups */
  const bk = h('ul', { class: 'backups' });
  const drawBackups = async () => {
    let list = [];
    try { list = await api('/backups'); } catch (e) { toast(t('net.error'), 'error'); }
    bk.replaceChildren(...(list.length ? list.map((b) => h('li', null, h('span', null, fmtDate(b.time)), h('code', null, b.name),
      h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: async () => {
        if (!(await confirmDialog({ title: t('set.restoreQ'), message: t('set.restoreMsg'), confirmLabel: t('set.restore'), danger: true }))) return;
        try { const r = await api(`/backups/${b.name}/restore`, { method: 'POST' }); setPublished(r.content); toast(t('set.restored'), 'success'); drawBackups(); }
        catch (e) { toast(e.status === 0 ? t('net.error') : t('srv.error'), 'error'); }
      } }, t('set.restore')))) : [h('li', { class: 'muted' }, t('set.noBackups'))]));
  };

  root.append(h('h1', null, t('set.title')), pwForm,
    h('section', { class: 'card-form' }, h('h2', null, t('set.export')), h('p', { class: 'muted' }, t('set.exportDesc')), exportBtn),
    h('section', { class: 'card-form' }, h('h2', null, t('set.import')), h('p', { class: 'muted' }, t('set.importDesc')), h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => fileIn.click() }, t('set.importBtn')), fileIn, importOut),
    h('section', { class: 'card-form' }, h('h2', null, t('set.backups')), h('p', { class: 'muted' }, t('set.backupsDesc')), bk));
  await drawBackups();
}

/* ---------------- messages (contact form inbox; saved directly on the server, not part of the draft) ---------------- */
export async function messagesView(root) {
  const list = h('div', { class: 'cards' });
  root.append(h('h1', null, t('msg.title')), list);
  let msgs = [];
  const patch = async (m, read) => { try { await api(`/messages/${m.id}`, { method: 'PATCH', body: { read } }); m.read = read; draw(); } catch (e) { toast(t('srv.error'), 'error'); } };
  const remove = async (m) => {
    if (!(await confirmDialog({ title: t('msg.deleteQ'), message: `${m.name} — ${m.subject}`, confirmLabel: t('delete'), danger: true }))) return;
    try { await api(`/messages/${m.id}`, { method: 'DELETE' }); msgs = msgs.filter((x) => x.id !== m.id); draw(); toast(t('msg.deleted'), 'success'); } catch (e) { toast(t('srv.error'), 'error'); }
  };
  function draw() {
    list.replaceChildren(...(msgs.length ? msgs.map((m) => {
      const status = m.delivered === true ? ['chip chip--ok', t('msg.delivered')] : m.delivered === false ? ['chip chip--warn', t('msg.notDelivered')] : ['chip', t('msg.stored')];
      return h('article', { class: `msg${m.read ? '' : ' is-unread'}` },
        h('div', { class: 'msg__head' },
          h('strong', null, m.subject),
          h('span', { class: 'muted', dir: 'ltr' }, fmtDate(m.at))),
        h('div', { class: 'row-card__chips' }, h('span', null, `${m.name} · `, h('a', { href: `mailto:${m.email}`, dir: 'ltr' }, m.email)),
          m.read ? null : h('span', { class: 'chip chip--sky' }, t('msg.unread')), h('span', { class: status[0], title: m.deliveryError || '' }, status[1])),
        h('p', { class: 'msg__body' }, m.message),
        h('div', { class: 'msg__actions' },
          h('a', { class: 'btn btn--ghost btn--sm', href: `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}` }, t('msg.reply')),
          h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => patch(m, !m.read) }, m.read ? t('msg.markUnread') : t('msg.markRead')),
          h('button', { class: 'btn btn--ghost btn--sm btn--danger-text', type: 'button', onclick: () => remove(m) }, t('delete'))));
    }) : [h('p', { class: 'empty' }, t('msg.empty'))]));
  }
  try { msgs = await api('/messages'); } catch (e) { toast(t('net.error'), 'error'); }
  draw();
}

/* ---------------- email delivery settings (server side only) ---------------- */
export async function emailView(root) {
  let s;
  try { s = await api('/settings'); } catch (e) { root.append(h('h1', null, t('em.title')), h('p', { class: 'notice' }, t('net.error'))); return; }
  const inp = (id, val, type = 'text', extra = {}) => h('input', { id, type, value: val ?? '', dir: 'ltr', ...extra });
  const provider = h('select', { id: 'emProv' }, ...[['none', t('em.none')], ['smtp', t('em.smtp')], ['formspree', t('em.formspree')]].map(([v, l]) => h('option', { value: v, selected: s.provider === v }, l)));
  const to = inp('emTo', s.toEmail, { id: 'email' }), endpoint = inp('emEnd', s.formspreeEndpoint, 'url');
  const host = inp('emHost', s.smtp.host), port = inp('emPort', s.smtp.port, 'number'), user = inp('emUser', s.smtp.user, 'text', { autocomplete: 'off' });
  const pass = inp('emPass', '', 'password', { autocomplete: 'new-password', placeholder: s.smtp.hasPass ? t('em.passKeep') : '' }), from = inp('emFrom', s.smtp.from);
  const secure = h('input', { type: 'checkbox', role: 'switch', id: 'emSec', checked: !!s.smtp.secure });
  const smtpBox = h('div', { class: 'form-grid' },
    h('div', { class: 'grid-2' }, field(t('em.host'), host, { id: 'emHost' }), field(t('em.port'), port, { id: 'emPort' })),
    h('div', { class: 'grid-2' }, field(t('em.user'), user, { id: 'emUser' }), field(t('em.pass'), pass, { id: 'emPass' })),
    field(t('em.from'), from, { id: 'emFrom' }), h('div', { class: 'field field--switch' }, secure, h('label', { for: 'emSec' }, t('em.secure'))));
  const fsBox = h('div', { class: 'form-grid' }, field(t('em.endpoint'), endpoint, { id: 'emEnd' }));
  const sync = () => { smtpBox.hidden = provider.value !== 'smtp'; fsBox.hidden = provider.value !== 'formspree'; };
  provider.addEventListener('change', sync); sync();
  const err = h('small', { class: 'field__err', role: 'alert' });
  const save = async () => {
    err.textContent = '';
    try {
      s = await api('/settings', { method: 'PUT', body: { provider: provider.value, toEmail: to.value, formspreeEndpoint: endpoint.value, smtp: { host: host.value, port: port.value, secure: secure.checked, user: user.value, pass: pass.value, from: from.value } } });
      pass.value = ''; pass.placeholder = s.smtp.hasPass ? t('em.passKeep') : ''; toast(t('em.saved'), 'success'); return true;
    } catch (e) { err.textContent = e.data && e.data.error === 'invalidEmail' ? t('err.invalidEmail') : e.data && e.data.error === 'invalidEndpoint' ? t('err.invalidUrl') : t('srv.error'); return false; }
  };
  const test = async () => {
    if (!(await save())) return;
    try { const r = await api('/settings/test', { method: 'POST' }); toast(r.skipped ? t('em.testSkip') : t('em.testOk'), r.skipped ? 'info' : 'success'); }
    catch (e) { toast(`${t('em.testFail')}${e.data && e.data.message ? `: ${e.data.message}` : ''}`, 'error'); }
  };
  root.append(h('h1', null, t('em.title')),
    h('form', { class: 'card-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); save(); } },
      h('p', { class: 'muted' }, t('em.intro')),
      field(t('em.provider'), provider, { id: 'emProv' }), field(t('em.to'), to, { id: 'emTo' }), smtpBox, fsBox, err,
      h('div', { class: 'form-actions' },
        h('button', { class: 'btn btn--primary', type: 'submit' }, t('em.save')),
        h('button', { class: 'btn btn--ghost', type: 'button', onclick: test }, t('em.test')))));
}
