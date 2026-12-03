/* Small DOM + UI helpers. Everything user-supplied goes through textContent (never innerHTML). */
import { t } from './i18n.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(kid)); }
  return el;
}

export const uid = () => `i${Math.random().toString(36).slice(2, 10)}`;
export const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const fmtDate = (d) => { try { return new Date(d).toLocaleString(document.documentElement.lang === 'ar' ? 'ar' : 'en', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return String(d); } };

export function toast(msg, type = 'info') {
  const n = h('div', { class: `toast toast--${type}`, role: type === 'error' ? 'alert' : 'status' }, msg);
  $('#toasts').append(n);
  setTimeout(() => n.remove(), type === 'error' ? 7000 : 3500);
}

/** Opens the shared <dialog>. build(close) returns the content node; resolves with the value passed to close() (null on Esc). */
export function showDialog(build, { wide = false } = {}) {
  const dlg = $('#dialog');
  return new Promise((resolve) => {
    let result = null;
    dlg.classList.toggle('dialog--wide', wide);
    dlg.replaceChildren(build((v) => { result = v === undefined ? true : v; dlg.close(); }));
    const done = () => { dlg.removeEventListener('close', done); dlg.replaceChildren(); resolve(result); };
    dlg.addEventListener('close', done);
    dlg.showModal();
  });
}

export function confirmDialog({ title, message, confirmLabel, danger = false }) {
  return showDialog((close) => h('div', { class: 'dialog__body', role: 'document' },
    h('h2', { id: 'dlgTitle' }, title),
    message ? h('p', null, message) : null,
    h('div', { class: 'dialog__actions' },
      h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => close(false) }, t('cancel')),
      h('button', { class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`, type: 'button', autofocus: true, onclick: () => close(true) }, confirmLabel || t('confirm'))))).then((v) => v === true);
}

export function infoDialog({ title, body, closeLabel }) {
  return showDialog((close) => h('div', { class: 'dialog__body' }, h('h2', null, title), body,
    h('div', { class: 'dialog__actions' }, h('button', { class: 'btn btn--primary', type: 'button', autofocus: true, onclick: () => close(true) }, closeLabel || t('close')))));
}

export const field = (labelText, control, { id, hint, errPath } = {}) =>
  h('div', { class: 'field' }, h('label', { for: id }, labelText), control, hint ? h('small', { class: 'hint' }, hint) : null,
    h('small', { class: 'field__err', role: 'alert', 'data-err': errPath || '' }));
