/* API client: JSON + CSRF header, 401 -> 'session-expired' event, typed errors */
let csrf = null;
export const setCsrf = (v) => { csrf = v; };

export class ApiError extends Error {
  constructor(status, data) { super((data && data.error) || 'error'); this.status = status; this.data = data || {}; }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { Accept: 'application/json' };
  if (csrf && method !== 'GET') headers['X-CSRF-Token'] = csrf;
  const opts = { method, headers, credentials: 'same-origin' };
  if (form) opts.body = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch(`/api${path}`, opts); } catch (e) { throw new ApiError(0, { error: 'network' }); }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && path !== '/login') document.dispatchEvent(new CustomEvent('session-expired'));
    throw new ApiError(res.status, data);
  }
  return data;
}
