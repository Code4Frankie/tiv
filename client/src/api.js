const BASE = import.meta.env.VITE_API_URL || '';

// A random id kept in this browser. It counts free answers on this device.
let memoryId = null;
export function visitorId() {
  const make = () => {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  try {
    let v = localStorage.getItem('tivVisitor');
    if (!v) { v = make(); localStorage.setItem('tivVisitor', v); }
    return v;
  } catch {
    return (memoryId ||= make());
  }
}

export const tokenStore = {
  get() { try { return localStorage.getItem('tivToken') || ''; } catch { return ''; } },
  set(t) { try { localStorage.setItem('tivToken', t); } catch { /* private mode */ } },
  clear() { try { localStorage.removeItem('tivToken'); } catch { /* ignore */ } },
};

async function req(path, opts = {}) {
  const token = tokenStore.get();
  const res = await fetch(`${BASE}/api${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'X-Visitor-Id': visitorId(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Request failed'); e.code = data.code; throw e; }
  return data;
}
const body = (o) => JSON.stringify(o);

export const auth = {
  me: () => req('/auth/me'),
  signIn: (b) => req('/auth/signin', { method: 'POST', body: body(b) }),
  signUp: (b) => req('/auth/signup', { method: 'POST', body: body(b) }),
  signUpAdmin: (b) => req('/auth/signup-admin', { method: 'POST', body: body(b) }),
  verifyEmail: (token) => req('/auth/verify-email', { method: 'POST', body: body({ token }) }),
  resendVerification: (email) => req('/auth/resend-verification', { method: 'POST', body: body({ email }) }),
  forgotPassword: (email) => req('/auth/forgot-password', { method: 'POST', body: body({ email }) }),
  resetPassword: (token, password) => req('/auth/reset-password', { method: 'POST', body: body({ token, password }) }),
};
export const chat = (message, history) => req('/chat', { method: 'POST', body: body({ message, history }) });
export const sendFeedback = (f) => req('/feedback', { method: 'POST', body: body(f) });
export const startPayment = () => req('/pay/start', { method: 'POST', body: body({}) });
export const verifyPayment = (reference) => req('/pay/verify', { method: 'POST', body: body({ reference }) });

export const words = {
  today: () => req('/words/today'),
  pending: () => req('/words/pending'),
  leaders: () => req('/words/leaders'),
  submit: (tiv, english) => req('/words', { method: 'POST', body: body({ tiv, english }) }),
  agree: (id) => req(`/words/${id}/agree`, { method: 'POST', body: '{}' }),
};

export const posts = {
  list: (before) => req(`/posts${before ? `?before=${encodeURIComponent(before)}` : ''}`),
  get: (id) => req(`/posts/${id}`),
  create: (p) => req('/posts', { method: 'POST', body: body(p) }),
  reply: (id, p) => req(`/posts/${id}/replies`, { method: 'POST', body: body(p) }),
  like: (id) => req(`/posts/${id}/like`, { method: 'POST', body: '{}' }),
  report: (id) => req(`/posts/${id}/report`, { method: 'POST', body: '{}' }),
  remove: (id) => req(`/posts/${id}`, { method: 'DELETE' }),
};

// Photos and voice notes are sent as the raw file, one at a time (members only).
export async function uploadMedia(blob) {
  const token = tokenStore.get();
  const res = await fetch(`${BASE}/api/media`, {
    method: 'POST',
    headers: { 'Content-Type': blob.type, 'X-Visitor-Id': visitorId(), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: blob,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data;
}
export const mediaUrl = (id) => `${BASE}/api/media/${id}`;

export const adminApi = () => ({
  contributions: (status = 'pending') => req(`/admin/contributions?status=${status}`),
  acceptContribution: (id) => req(`/admin/contributions/${id}/accept`, { method: 'POST', body: '{}' }),
  rejectContribution: (id) => req(`/admin/contributions/${id}/reject`, { method: 'POST', body: '{}' }),
  posts: (filter = 'reported') => req(`/admin/posts?filter=${filter}`),
  setPostStatus: (id, status) => req(`/admin/posts/${id}`, { method: 'PATCH', body: body({ status }) }),
  status: () => req('/admin/status'),
  promo: () => req('/admin/promo'),
  users: () => req('/admin/users'),
  setDisabled: (id, disabled) => req(`/admin/users/${id}`, { method: 'PATCH', body: body({ disabled }) }),
  entries: (search = '') => req(`/admin/entries?search=${encodeURIComponent(search)}`),
  verify: (id, verified) => req(`/admin/entries/${id}`, { method: 'PATCH', body: body({ verified }) }),
  importWords: (payload) => req('/admin/import', { method: 'POST', body: body(payload) }),
  feedback: () => req('/admin/feedback'),
  examples: () => req('/admin/examples'),
  addExample: (q, a) => req('/admin/examples', { method: 'POST', body: body({ q, a }) }),
  deleteExample: (id) => req(`/admin/examples/${id}`, { method: 'DELETE' }),
});

export const families = {
  list: (q = '') => req(`/families${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  join: (slug, note) => req(`/families/${encodeURIComponent(slug)}/join`, { method: 'POST', body: body({ note }) }),
  approve: (slug, uid) => req(`/families/${encodeURIComponent(slug)}/requests/${uid}/approve`, { method: 'POST', body: '{}' }),
  decline: (slug, uid) => req(`/families/${encodeURIComponent(slug)}/requests/${uid}/decline`, { method: 'POST', body: '{}' }),
  removeMember: (slug, uid) => req(`/families/${encodeURIComponent(slug)}/members/${uid}`, { method: 'DELETE' }),
  get: (slug) => req(`/families/${encodeURIComponent(slug)}`),
  create: (b) => req('/families', { method: 'POST', body: body(b) }),
  add: (slug, b) => req(`/families/${encodeURIComponent(slug)}/people`, { method: 'POST', body: body(b) }),
  edit: (slug, id, b) => req(`/families/${encodeURIComponent(slug)}/people/${id}`, { method: 'PATCH', body: body(b) }),
  remove: (slug, id) => req(`/families/${encodeURIComponent(slug)}/people/${id}`, { method: 'DELETE' }),
  removeTree: (slug) => req(`/families/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
};

export const promo = { get: () => req('/promo') };
