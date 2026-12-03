/* Dashboard entry: auth, shell, router, publish flow */
import { api, setCsrf } from './api.js';
import { t, lbl, setLang, getLang } from './i18n.js';
import { S, same, load, setPublished, isDirty, onChange, storedDraft, clearStored } from './state.js';
import { checkAll } from './check.js';
import { renderMedia } from './media.js';
import { overviewView, listView, itemView, profileView, settingsView, messagesView, emailView, LIST_SECTIONS } from './views.js';
import { h, $, $$, toast, showDialog, infoDialog, fmtDate } from './ui.js';

let booted = false, cleanup = null;
const shell = $('#shell'), loginView = $('#loginView'), view = $('#view');

/* ------------------------------ auth views ------------------------------ */
function showLogin(noticeKey) {
  $('#boot').hidden = true; shell.hidden = true; loginView.hidden = false;
  const n = $('#loginNotice'); n.hidden = !noticeKey; if (noticeKey) n.textContent = t(noticeKey);
  $('#loginPw').value = ''; $('#loginPw').focus();
}
function showShell() { $('#boot').hidden = true; loginView.hidden = true; shell.hidden = false; }

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pw = $('#loginPw').value, err = $('#loginErr');
  err.textContent = '';
  if (!pw) { err.textContent = t('login.required'); return; }
  try {
    const r = await api('/login', { method: 'POST', body: { password: pw } });
    setCsrf(r.csrf); err.textContent = '';
    if (!booted) await initApp(); else { showShell(); render(); }
  } catch (er) {
    err.textContent = er.status === 429 ? t('login.locked') : er.status === 503 ? t('login.notConfigured') : er.status === 0 ? t('net.error') : er.status === 401 ? t('login.invalid') : t('srv.error');
    $('#loginPw').select();
  }
});
document.addEventListener('session-expired', () => { if (!loginView.hidden) return; setCsrf(null); showLogin('login.expired'); });
$('#logoutBtn').addEventListener('click', async () => { try { await api('/logout', { method: 'POST' }); } catch (e) { /* already logged out */ } setCsrf(null); showLogin(); });

/* ------------------------------ language ------------------------------ */
$$('.lang__btn').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
$('#loginLang').addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));
document.addEventListener('adminlang', () => { if (booted && !shell.hidden) { render(); } updateStatus(); });

/* ------------------------------ status + publish ------------------------------ */
function updateStatus(state) {
  const s = $('#saveStatus');
  if (!booted) { s.textContent = ''; return; }
  const dirty = isDirty();
  s.className = `status ${state === 'error' ? 'is-error' : dirty ? 'is-dirty' : 'is-ok'}`;
  s.textContent = state === 'publishing' ? t('status.publishing') : state === 'error' ? t('status.failed') : dirty ? `${t('status.dirty')} · ${t('status.draft')}` : t('status.saved');
  $('#publishBtn').classList.toggle('is-pulse', dirty);
}
onChange(() => { updateStatus(); if (booted && S.schema) buildNav(parseHash().name); });

function errorList(errs) {
  return h('ul', { class: 'err-list' }, ...errs.slice(0, 30).map((e) => {
    const [sec, a, ...rest] = e.path.split('.');
    const spec = S.schema.section[sec];
    let href = '#/profile', where = spec ? lbl(spec.label) : e.path, fieldPath = [a, ...rest];
    if (spec && spec.kind === 'list') {
      const item = S.draft[sec][+a];
      href = item ? `#/${sec}/${encodeURIComponent(item.id)}` : `#/${sec}`;
      where = `${lbl(spec.label)} #${+a + 1}`; fieldPath = rest;
    }
    const f = spec && spec.fields.find((x) => x.key === fieldPath[0]);
    const what = `${f ? lbl(f.label) : fieldPath[0] || ''}${fieldPath.includes('ar') ? ' (AR)' : fieldPath.includes('en') ? ' (EN)' : ''}`;
    return h('li', null, h('a', { href, 'data-close': '1' }, `${where} → ${what}`), ` — ${t(`err.${e.code}`, { max: e.max })}`);
  }));
}
function showErrors(errs) {
  showDialog((close) => {
    const list = errorList(errs);
    list.addEventListener('click', (ev) => { if (ev.target.closest('a')) close(true); });
    return h('div', { class: 'dialog__body' }, h('h2', null, t('pub.errorsTitle')), h('p', null, t('pub.errorsMsg')), list,
      h('div', { class: 'dialog__actions' }, h('button', { class: 'btn btn--primary', type: 'button', autofocus: true, onclick: () => close(true) }, t('close'))));
  });
}

async function publish() {
  if (!isDirty()) { toast(t('pub.noChanges')); return; }
  const errs = checkAll(S.schema, S.draft);
  if (errs.length) { showErrors(errs); return; }
  const btn = $('#publishBtn'); btn.disabled = true; updateStatus('publishing');
  try {
    const r = await api('/content', { method: 'PUT', body: S.draft });
    setPublished(r.content); S.lastSaved = r.savedAt;
    toast(t('pub.ok'), 'success'); render();
  } catch (e) {
    if (e.status === 422 && e.data.errors) { showErrors(e.data.errors); updateStatus('error'); }
    else if (e.status === 0) { toast(t('pub.network'), 'error'); updateStatus('error'); }
    else if (e.status !== 401) { toast(t('srv.error'), 'error'); updateStatus('error'); }
  } finally { btn.disabled = false; updateStatus(); }
}
$('#publishBtn').addEventListener('click', publish);
addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });

/* ------------------------------ router ------------------------------ */
function parseHash() {
  const [, name = 'overview', id] = location.hash.replace(/^#/, '').split('/');
  return { name: name || 'overview', id: id ? decodeURIComponent(id) : null };
}

function buildNav(current) {
  const link = (name, label, extra) => h('a', { href: `#/${name}`, 'aria-current': current === name ? 'page' : null }, label, extra || null);
  $('#sideNav').replaceChildren(
    link('overview', t('nav.overview')), link('profile', t('nav.profile')),
    h('hr'),
    ...LIST_SECTIONS.map((n) => link(n, lbl(S.schema.section[n].label), h('span', { class: 'count', 'aria-hidden': 'true' }, String(S.draft[n].length)))),
    h('hr'),
    link('messages', t('nav.messages')), link('email', t('nav.email')), link('media', t('nav.media')), link('settings', t('nav.settings')));
}

async function render() {
  if (!booted) return;
  if (cleanup) { cleanup(); cleanup = null; }
  const { name, id } = parseHash();
  view.replaceChildren(h('div', { id: 'announcer', class: 'sr-only', 'aria-live': 'polite' }));
  buildNav(name);
  closeDrawer();
  if (name === 'overview') overviewView(view, S.lastSaved);
  else if (name === 'profile') profileView(view);
  else if (name === 'media') { view.append(h('h1', null, t('media.title'))); cleanup = await renderMedia(view); }
  else if (name === 'settings') await settingsView(view);
  else if (name === 'messages') await messagesView(view);
  else if (name === 'email') await emailView(view);
  else if (LIST_SECTIONS.includes(name)) { if (id) itemView(view, name, id); else listView(view, name); }
  else overviewView(view, S.lastSaved);
  updateStatus();
}
let lastKey = '';
addEventListener('hashchange', () => { lastKey = location.hash; render(); view.focus({ preventScroll: true }); scrollTo(0, 0); });

/* ------------------------------ drawer (mobile) ------------------------------ */
const menuBtn = $('#menuBtn'), scrim = $('#scrim');
function closeDrawer() { shell.classList.remove('drawer-open'); menuBtn.setAttribute('aria-expanded', 'false'); scrim.hidden = true; }
menuBtn.addEventListener('click', () => {
  const open = !shell.classList.contains('drawer-open');
  shell.classList.toggle('drawer-open', open); menuBtn.setAttribute('aria-expanded', String(open)); scrim.hidden = !open;
  if (open) $('#sideNav a').focus();
});
scrim.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shell.classList.contains('drawer-open')) { closeDrawer(); menuBtn.focus(); } });

/* ------------------------------ boot ------------------------------ */
async function initApp() {
  try {
    const [schema, content, backups] = await Promise.all([api('/schema'), api('/content'), api('/backups')]);
    S.schema = schema; S.lastSaved = backups[0] ? backups[0].time : null;
    load(content);
    const stored = storedDraft();
    if (stored && stored.draft && !same(stored.draft, content)) {
      const restore = await showDialog((close) => h('div', { class: 'dialog__body' }, h('h2', null, t('draft.found')), h('p', null, t('draft.msg', { time: fmtDate(stored.savedAt) })),
        h('div', { class: 'dialog__actions' },
          h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => close(false) }, t('draft.discard')),
          h('button', { class: 'btn btn--primary', type: 'button', autofocus: true, onclick: () => close(true) }, t('draft.restore')))));
      if (restore) load(content, stored.draft); else clearStored();
    }
    booted = true; showShell(); render();
  } catch (e) {
    if (e.status === 401) return;
    $('#boot').hidden = false; $('#boot').textContent = t('net.error');
  }
}

(async function boot() {
  setLang(getLang());
  let me = null;
  try { me = await api('/me'); } catch (e) { $('#boot').textContent = t('net.error'); return; }
  if (me.authenticated) { setCsrf(me.csrf); await initApp(); } else showLogin();
})();
