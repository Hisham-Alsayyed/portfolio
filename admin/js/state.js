/* Draft state: working copy of content.json, auto-saved to localStorage, compared to the published copy. */
const KEY = 'portfolio-admin-draft-v1';

export const S = { server: null, draft: null, schema: null, lastSaved: null };
export const clone = (o) => JSON.parse(JSON.stringify(o));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const isDirty = () => !!S.draft && !same(S.draft, S.server);

const bus = new EventTarget();
export const onChange = (fn) => bus.addEventListener('change', fn);
const emit = () => bus.dispatchEvent(new Event('change'));

let timer;
function persist() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      if (isDirty()) localStorage.setItem(KEY, JSON.stringify({ draft: S.draft, savedAt: Date.now() }));
      else localStorage.removeItem(KEY);
    } catch (e) { /* storage full or disabled */ }
  }, 250);
}

export const storedDraft = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
export const clearStored = () => { clearTimeout(timer); try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };

export function load(server, draft = null) {
  S.server = clone(server);
  S.draft = clone(draft || server);
  persist(); emit();
}
export function setPublished(content) { S.server = clone(content); S.draft = clone(content); clearStored(); emit(); }

/** Apply a change to the draft; persists and notifies. */
export function mutate(fn) { fn(S.draft); persist(); emit(); }
export const touch = () => { persist(); emit(); };
export function discardDraft() { S.draft = clone(S.server); clearStored(); emit(); }
