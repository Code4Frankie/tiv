const BASE = import.meta.env.VITE_API_URL || '';

async function req(path, { key, ...opts } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
const body = (o) => JSON.stringify(o);

export const chat = (message, history) => req('/chat', { method: 'POST', body: body({ message, history }) });
export const sendFeedback = (f) => req('/feedback', { method: 'POST', body: body(f) });

export const adminApi = (key) => ({
  entries: (search = '') => req(`/admin/entries?search=${encodeURIComponent(search)}`, { key }),
  verify: (id, verified) => req(`/admin/entries/${id}`, { key, method: 'PATCH', body: body({ verified }) }),
  importWords: (payload) => req('/admin/import', { key, method: 'POST', body: body(payload) }),
  feedback: () => req('/admin/feedback', { key }),
  examples: () => req('/admin/examples', { key }),
  addExample: (q, a) => req('/admin/examples', { key, method: 'POST', body: body({ q, a }) }),
  deleteExample: (id) => req(`/admin/examples/${id}`, { key, method: 'DELETE' }),
});
