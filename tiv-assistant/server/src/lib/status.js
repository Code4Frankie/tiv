// Remembers whether the AI service worked on the last attempt (shown on the admin page).
export const aiHealth = { ok: true, reason: '', at: null };

export function markAi(ok, err) {
  aiHealth.ok = ok;
  aiHealth.at = new Date().toISOString();
  aiHealth.reason = ok ? '' : /credit balance/i.test(err?.message || '') ? 'no_credit' : 'error';
}
