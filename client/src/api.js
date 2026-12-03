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
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const body = (o) => JSON.stringify(o);

export const auth = {
  me: () => req('/auth/me'),
  signIn: (b) => req('/auth/signin', { method: 'POST', body: body(b) }),
  signUp: (b) => req('/auth/signup', { method: 'POST', body: body(b) }),
  signUpAdmin: (b) => req('/auth/signup-admin', { method: 'POST', body: body(b) }),
};
export const chat = (message, history) => req('/chat', { method: 'POST', body: body({ message, history }) });
export const sendFeedback = (f) => req('/feedback', { method: 'POST', body: body(f) });
export const startPayment = () => req('/pay/start', { method: 'POST', body: body({}) });
export const verifyPayment = (reference) => req('/pay/verify', { method: 'POST', body: body({ reference }) });

export const adminApi = () => ({
  status: () => req('/admin/status'),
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
