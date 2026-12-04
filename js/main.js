/* =========================================================
   main.js — site behaviour (small functions, one init)
   All content comes from /api/content (static fallback: data/content.json), edited via /admin.
   User data is only ever inserted with textContent / validated URLs.
   ========================================================= */
(function () {
  'use strict';

  let content = null;
  let activeFilter = 'all';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const t = (k) => I18N.t(k);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  const L = (v) => (v && typeof v === 'object' ? (v[I18N.lang] || v.en || '') : (v || ''));
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), content);
  const visible = (arr) => (arr || []).filter((x) => x.visible !== false);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const safeUrl = (u) => {
    if (!u || typeof u !== 'string') return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
    return /^assets\/[\w./-]+$/.test(u) ? u : '';
  };
  const link = (url, cls, text, external) => {
    const a = el('a', cls, text); const u = safeUrl(url);
    if (u) a.href = u;
    if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  };
  const ltr = (parent, text) => { parent.dir = 'ltr'; parent.textContent = text; return parent; };

  /* lazy image with intrinsic size + graceful fallback */
  function makeImg(im, cls, eager) {
    if (!im || !safeUrl(im.url) || /\.pdf$/i.test(im.url)) return null;
    const img = new Image();
    img.src = im.url; img.alt = L(im.alt); img.decoding = 'async'; img.loading = eager ? 'eager' : 'lazy';
    if (im.w && im.h) { img.width = im.w; img.height = im.h; }
    if (cls) img.className = cls;
    img.addEventListener('error', () => img.remove(), { once: true });
    return img;
  }

  /* ---------- social icons ---------- */
  const PATHS = {
    github: 'M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.500-1.300-5.500-5.900 0-1.300.5-2.400 1.200-3.200 0-.4-.5-1.600.1-3.200 0 0 1-.3 3.300 1.200a11.500 11.500 0 0 1 6 0C17.300 4.700 18.300 5 18.300 5c.7 1.600.2 2.800.1 3.200.8.800 1.200 1.900 1.200 3.200 0 4.600-2.800 5.600-5.500 5.900.4.400.8 1.100.8 2.200v3.300c0 .3.2.7.8.6A12 12 0 0 0 12 .3',
    linkedin: 'M20.4 20.5h-3.600v-5.600c0-1.300 0-3-1.800-3s-2.100 1.400-2.100 2.900v5.700H9.400V9h3.400v1.600c.5-.9 1.600-1.900 3.400-1.900 3.600 0 4.300 2.400 4.300 5.500v6.300zM5.300 7.400a2.100 2.100 0 1 1 0-4.200 2.100 2.100 0 0 1 0 4.200zm1.800 13.100H3.600V9h3.500v11.500z',
    email: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.500 2.300v.4l7.500 5.200 7.500-5.200v-.4h-15zm15 2.800-7.500 5.200-7.500-5.200V17h15v-6.900z',
    phone: 'M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.2c1.100.4 2.300.6 3.600.6a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.300.2 2.500.6 3.600a1 1 0 0 1-.3 1z',
    website: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.900 9h-3a15.700 15.700 0 0 0-1.300-5.300A8 8 0 0 1 18.900 11zM12 4c.8 1 1.600 3 1.900 7h-3.800c.3-4 1.100-6 1.900-7zM4.100 13h3a15.700 15.700 0 0 0 1.300 5.300A8 8 0 0 1 4.100 13zm3-2h-3a8 8 0 0 1 4.300-5.300A15.700 15.700 0 0 0 7.100 11zm4.900 9c-.8-1-1.600-3-1.900-7h3.800c-.3 4-1.100 6-1.900 7zm2.600-1.700a15.700 15.700 0 0 0 1.300-5.300h3a8 8 0 0 1-4.300 5.300z'
  };
  const GLYPH = { x: 'X', facebook: 'f', youtube: 'yt', telegram: 'tg' };
  function socialIcon(platform) {
    const a = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    a.setAttribute('viewBox', '0 0 24 24'); a.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    if (platform === 'instagram') {
      p.setAttribute('d', 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z');
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', '17.5'); dot.setAttribute('cy', '6.5'); dot.setAttribute('r', '1.2');
      a.append(p, dot);
    } else {
      p.setAttribute('d', platform === 'whatsapp' ? $('#navWa path').getAttribute('d') : PATHS[platform] || PATHS.website); a.append(p);
    }
    return a;
  }
  function socialItem(s) {
    const key = String(s.platform || '').toLowerCase();
    const a = link(s.url, null, null, true);
    a.dataset.platform = key; a.setAttribute('aria-label', L(s.label) || key);
    a.title = L(s.label) || key;
    if (GLYPH[key] && !PATHS[key]) a.append(el('span', 'glyph', GLYPH[key])); else a.append(socialIcon(key));
    const li = el('li'); li.append(a); return li;
  }
  function renderSocials() {
    const items = visible(content.socials).filter((s) => safeUrl(s.url));
    for (const id of ['#heroSocial', '#contactSocial', '#footerSocial']) {
      const ul = $(id); ul.setAttribute('aria-label', t('social.aria'));
      ul.replaceChildren(...items.map(socialItem)); ul.hidden = !items.length;
    }
  }

  /* ---------- content loading ---------- */
  async function loadContent() {
    for (const url of ['api/content', 'data/content.json']) {
      try {
        const r = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-cache' });
        if (r.ok) return await r.json();
      } catch (e) { /* try the next source */ }
    }
    throw new Error('Content unavailable');
  }

  /* ---------- theme overrides from the dashboard ---------- */
  function applyTheme() {
    const s = content.site || {}, root = document.documentElement.style;
    if (/^#[0-9a-f]{6}$/i.test(s.colorPrimary)) {
      root.setProperty('--cta-green', s.colorPrimary);
      root.setProperty('--brand', `color-mix(in srgb, ${s.colorPrimary} 55%, #1d1b18)`);
    }
    if (/^#[0-9a-f]{6}$/i.test(s.colorAccent)) {
      root.setProperty('--accent', s.colorAccent);
      root.setProperty('--color-secondary-300', s.colorAccent);
    }
  }

  /* ---------- language independent bindings (run once) ---------- */
  function renderStatic() {
    $$('a[data-cv]').forEach((a) => { const u = safeUrl(content.cv && content.cv.path); if (u) a.href = u; else a.hidden = true; });
    $('#year').textContent = new Date().getFullYear();
    const frame = $('#heroPhoto .hero__photo-frame');
    const im = makeImg(content.profile.photo, null, true);
    if (im) frame.replaceChildren(im);
    const og = content.site && content.site.ogImage && content.site.ogImage.url || content.profile.photo && content.profile.photo.url;
    if (safeUrl(og)) $('meta[property="og:image"]').content = new URL(og, location.href).href;
    $('meta[property="og:url"]').content = location.origin + '/';
  }

  /* ---------- language dependent rendering ---------- */
  function renderLang() {
    $$('[data-c]').forEach((n) => { n.textContent = L(get(n.dataset.c)); });
    $('#heroBadgeWrap').hidden = !L(content.profile.badge);
    const site = content.site || {};
    const title = L(site.title) || `${L(content.profile.name)} | ${L(content.profile.title)}`;
    const desc = L(site.description) || L(content.profile.summary);
    document.title = title;
    $('meta[property="og:title"]').content = title;
    if (desc) { $('meta[name="description"]').content = desc; $('meta[property="og:description"]').content = desc; }
    const photo = $('#heroPhoto img');
    if (photo) photo.alt = L(content.profile.photo.alt) || L(content.profile.name);
    renderSocials();
    renderFacts(); renderContact();
    const token = ++renderToken;   // heavy sections render in separate tasks to keep the main thread free
    const steps = [renderSkills, renderExperience, renderProjects, renderEducation, renderCerts, () => { updateNav(); revealScan(); }];
    const next = () => { if (token !== renderToken) return; const s = steps.shift(); if (!s) return; s(); setTimeout(next, 0); };
    next();
  }
  let renderToken = 0;

  function renderFacts() {
    const f = content.facts || {};
    const rows = ['location', 'experience', 'education', 'languages'].filter((k) => L(f[k]));
    $('#facts').replaceChildren(...rows.map((k) => { const d = el('div'); d.append(el('dt', null, t(`facts.${k}`)), el('dd', null, L(f[k]))); return d; }));
    $('#facts').hidden = !rows.length;
  }

  function renderContact() {
    const c = content.contact || {}, rows = [];
    const row = (label, node) => { const li = el('li'); li.append(el('span', 'contact__label', label), node); rows.push(li); };
    if (c.email) row(t('contact.email'), ltr(link(`mailto:${c.email}`, null, c.email), c.email));
    if (c.showPhone && c.phone) row(t('contact.phone'), ltr(link(`tel:${c.phone.replace(/[^+\d]/g, '')}`, null, c.phone), c.phone));
    const loc = L((content.facts || {}).location);
    if (loc) row(t('contact.location'), el('span', null, loc));
    const wa = $('#navWa'); if (wa && c.phone) wa.href = `https://wa.me/${c.phone.replace(/\D/g, '')}`;
    $('#contactList').replaceChildren(...rows);
  }

  function renderSkills() {
    const groups = new Map();
    for (const s of visible(content.skills)) { const k = L(s.category) || '—'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
    $('#skillGroups').replaceChildren(...[...groups].map(([cat, list]) => {
      const card = el('article', 'skill-group card reveal'), ul = el('ul');
      card.append(el('h3', null, cat), ul);
      list.forEach((s) => { const li = el('li', 'chip', L(s.name)); if (s.level) li.title = s.level; ul.append(li); });
      return card;
    }));
    setSection('skills', groups.size > 0);
  }

  function timelineItem(date, title, org, text, extra) {
    const li = el('li', 'timeline__item reveal'), card = el('article', 'card timeline__card');
    const dot = el('span', 'timeline__dot'); dot.setAttribute('aria-hidden', 'true');
    li.append(dot, card);
    if (date) {
      const ar = I18N.lang === 'ar';
      const label = ar ? date.replace(/Currently enrolled/gi, 'طالب').replace(/Graduate/gi, 'خريج').replace(/Present/gi, 'الآن').replace(/\s*[–—]\s*/g, ' إلى ') : date;
      const badge = el('span', 'chip chip--lilac timeline__date', label);
      badge.dir = ar ? 'rtl' : 'ltr'; card.append(badge);
    }
    card.append(el('h3', null, title));
    if (org) card.append(el('p', 'timeline__org', org));
    if (text) card.append(el('p', null, text));
    return li;
  }
  function renderExperience() {
    const list = visible(content.experience);
    $('#expList').replaceChildren(...list.map((e) => timelineItem(e.year, L(e.role), L(e.org), L(e.text))));
    setSection('experience', list.length > 0);
  }
  function renderEducation() {
    const list = visible(content.education);
    $('#eduList').replaceChildren(...list.map((e) => timelineItem(e.dates, L(e.degree), L(e.school), L(e.details))));
    $('#eduCol').hidden = !list.length;
  }

  function renderCerts() {
    const list = visible(content.certificates);
    $('#certGrid').replaceChildren(...list.map((c) => {
      const li = el('li', 'cert card reveal');
      if (c.year) li.append(ltr(el('span', 'chip chip--mint'), c.year));
      li.append(el('h4', null, L(c.title)), el('p', 'cert__issuer', L(c.issuer)));
      if (safeUrl(c.url)) li.append(link(c.url, 'cert__link', t('edu.view'), true));
      else if (c.file && /\.pdf$/i.test(c.file.url || '') && safeUrl(c.file.url)) li.append(link(c.file.url, 'cert__link', t('edu.view'), true));
      const im = makeImg(c.file, 'cert__img'); if (im) li.append(im);
      return li;
    }));
    const e = $('#certEmpty'); e.hidden = list.length > 0; e.textContent = t('edu.certEmpty');
    $('#certCol').hidden = (content.site || {}).showCertificates === false;
    setSection('education', true);
  }

  /* ---------- projects ---------- */
  function renderProjects() {
    const all = visible(content.projects), grid = $('#projectGrid'), empty = $('#projectEmpty'), bar = $('#projectFilters');
    bar.hidden = true;
    bar.replaceChildren();
    grid.replaceChildren(...all.map(projectCard));
    empty.hidden = all.length > 0;
    if (!all.length) {
      empty.replaceChildren(el('span', null, t('projects.empty')));
      const gh = visible(content.socials).find((s) => String(s.platform).toLowerCase() === 'github' && safeUrl(s.url));
      if (gh) empty.append(link(gh.url, 'btn btn--code btn--sm', t('projects.github'), true));
    }
  }

  function projectCard(p) {
    const card = el('article', 'project card reveal'), vis = el('div', 'project__visual'), body = el('div', 'project__body');
    const im = makeImg(p.cover, null); if (im) vis.append(im);
    card.append(vis, body);
    if (L(p.category)) body.append(el('span', 'project__cat', L(p.category)));
    body.append(el('h3', 'project__title', L(p.title)));
    if (L(p.description)) body.append(el('p', 'project__desc', L(p.description)));
    if ((p.tech || []).length) { const tg = el('ul', 'tags'); p.tech.forEach((x) => tg.append(el('li', 'chip', x))); body.append(tg); }
    const act = el('div', 'project__actions');
    const more = el('button', 'btn btn--details btn--sm', t('projects.details')); more.type = 'button';
    more.addEventListener('click', () => openProject(p, more));
    act.append(more);
    if (safeUrl(p.live)) act.append(link(p.live, 'btn btn--live btn--sm', t('projects.live'), true));
    if (safeUrl(p.github)) act.append(link(p.github, 'btn btn--code btn--sm', t('projects.code'), true));
    body.append(act);
    return card;
  }

  function openProject(p, opener) {
    const dlg = $('#projectModal'), body = $('#pmBody');
    const close = el('button', 'btn btn--close btn--sm modal__close', t('projects.close')); close.type = 'button';
    const h = el('h3', null, L(p.title)); h.id = 'pmTitle';
    const nodes = [close, h];
    const cover = makeImg(p.cover, 'modal__cover'); if (cover) nodes.push(cover);
    if (L(p.description)) nodes.push(el('p', null, L(p.description)));
    if ((p.highlights || []).length) { const ul = el('ul', 'modal__list'); p.highlights.forEach((x) => ul.append(el('li', null, L(x)))); nodes.push(ul); }
    if ((p.tech || []).length) { const tg = el('ul', 'tags'); p.tech.forEach((x) => tg.append(el('li', 'chip', x))); nodes.push(tg); }
    const imgs = (p.gallery || []).map((g) => makeImg(g)).filter(Boolean);
    if (imgs.length) { const g = el('div', 'gallery'); g.append(...imgs); nodes.push(g); }
    const act = el('div', 'project__actions');
    if (safeUrl(p.live)) act.append(link(p.live, 'btn btn--live btn--sm', t('projects.live'), true));
    if (safeUrl(p.github)) act.append(link(p.github, 'btn btn--code btn--sm', t('projects.code'), true));
    if (act.children.length) nodes.push(act);
    body.replaceChildren(...nodes);
    close.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }, { once: true });
    dlg.addEventListener('close', () => opener && opener.focus(), { once: true });
    dlg.showModal();
  }

  /* ---------- sections / nav ---------- */
  function setSection(id, show) {
    const s = document.getElementById(id); if (s) s.hidden = !show;
    $$(`.nav__links a[href="#${id}"]`).forEach((a) => { a.parentElement.hidden = !show; });
  }

  function updateNav() {
    const links = $$('.nav__links a').filter((a) => !a.parentElement.hidden);
    const sections = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    if (updateNav.io) updateNav.io.disconnect();
    updateNav.io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) links.forEach((a) => { const on = a.getAttribute('href') === `#${e.target.id}`; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => updateNav.io.observe(s));
  }

  function initNav() {
    const header = $('#header'), toggle = $('#navToggle'), menu = $('#navLinks');
    const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 10);
    onScroll(); addEventListener('scroll', onScroll, { passive: true });
    const setOpen = (open) => { menu.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', (e) => { if (menu.classList.contains('is-open') && !e.target.closest('#navLinks') && !e.target.closest('#navToggle')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const setTheme = (th, save) => { document.documentElement.setAttribute('data-theme', th); if (themeMeta) themeMeta.content = th === 'dark' ? '#151412' : '#f4ebe0'; if (save) { try { localStorage.setItem('theme', th); } catch (e) { /* ignore */ } } };
    setTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
    $('#themeSwitch').addEventListener('click', () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
    $('#langSwitch').addEventListener('click', () => I18N.setLang(I18N.lang === 'en' ? 'ar' : 'en'));
  }

  /* ---------- scroll reveal ---------- */
  let revealIO = null;
  function revealScan() {
    const pending = $$('.reveal:not(.is-visible)');
    if (reduceMotion || !('IntersectionObserver' in window)) { pending.forEach((n) => n.classList.add('is-visible')); return; }
    revealIO = revealIO || new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    pending.forEach((n, i) => { n.style.setProperty('--d', `${Math.min(i % 4, 3) * 0.06}s`); revealIO.observe(n); });
  }

  /* ---------- contact form ---------- */
  function initForm() {
    const form = $('#contactForm'), status = $('#formStatus'), btn = $('#formBtn');
    const loadedAt = Date.now();
    const setErr = (name, msg) => {
      const span = $(`[data-err="${name}"]`, form), input = form.elements[name];
      span.textContent = msg || ''; if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
    };
    const validate = () => {
      const v = Object.fromEntries(new FormData(form)); let first = null;
      const check = (name, bad, msg) => { setErr(name, bad ? t(msg) : ''); if (bad && !first) first = form.elements[name]; };
      check('name', (v.name || '').trim().length < 2, 'form.err.required');
      check('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v.email || '').trim()), 'form.err.email');
      check('subject', (v.subject || '').trim().length < 2, 'form.err.required');
      check('message', (v.message || '').trim().length < 10, 'form.err.short');
      if (first) first.focus();
      return !first;
    };
    form.addEventListener('input', (e) => { if (e.target.name) setErr(e.target.name, ''); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); status.textContent = ''; status.className = 'form__status';
      if (!validate()) return;
      btn.disabled = true; btn.classList.add('is-loading'); btn.firstElementChild.textContent = t('form.sending');
      try {
        const data = Object.fromEntries(new FormData(form)), key = ((content.contact || {}).formKey || '').trim();
        const toServer = () => fetch('api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, t: loadedAt }) });
        if (key) {
          /* direct-to-email delivery (Web3Forms); the local server inbox is a best-effort copy */
          if (data.website) return;
          const w = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ access_key: key, name: data.name, email: data.email, subject: `[Portfolio] ${data.subject}`, message: data.message, from_name: 'Portfolio contact form', botcheck: '' }) });
          const wd = await w.json().catch(() => ({}));
          if (!w.ok || wd.success === false) throw new Error('send: ' + (wd.message || w.status));
          toServer().catch(() => {});
        } else {
          const r = await toServer();
          if (r.status === 422) { const d = await r.json(); for (const k of Object.keys(d.errors || {})) setErr(k, t(k === 'email' ? 'form.err.email' : k === 'message' ? 'form.err.short' : 'form.err.required')); throw new Error('validation'); }
          if (r.status === 429) { status.textContent = t('form.rate'); status.classList.add('is-err'); return; }
          if (!r.ok) throw new Error('send');
        }
        form.reset(); status.textContent = t('form.ok'); status.classList.add('is-ok');
      } catch (err) {
        if (err.message !== 'validation') {
          console.warn('Contact form failed:', err.message);
          status.textContent = t('form.error') + ' ';
          const to = (content.contact || {}).email, v = Object.fromEntries(new FormData(form));
          if (to) status.append(link(`mailto:${to}?subject=${encodeURIComponent(v.subject || '')}&body=${encodeURIComponent(v.message || '')}`, null, to, false));
          status.classList.add('is-err');
        }
      } finally { btn.disabled = false; btn.classList.remove('is-loading'); btn.firstElementChild.textContent = t('form.send'); }
    });
  }

  /* ---------- init ---------- */
  async function init() {
    initNav(); initForm();
    try { content = await loadContent(); }
    catch (e) { $('#main').prepend(el('p', 'empty container', 'Content could not be loaded. Please try again later.')); I18N.init(); return; }
    applyTheme(); renderStatic();
    document.addEventListener('langchange', renderLang);
    I18N.init();   // fires 'langchange' which builds all dynamic parts
    const fonts = $('#gfonts'); if (fonts) { fonts.media = 'all'; }
  }
  init();
})();
