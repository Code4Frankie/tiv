// New Year reward: people who create an account during the window get a 3GB data reward after adding 10 Tiv words.
// Everything can be changed on Render without touching the code.
const WINDOW_HOURS = 72;
const DEFAULT_START = '2026-12-31T16:42:00+01:00'; // 31 Dec 2026, Nigeria time
export function promoCfg() {
  const start = Date.parse(process.env.PROMO_START || DEFAULT_START);
  const hours = Number(process.env.PROMO_HOURS) > 0 ? Number(process.env.PROMO_HOURS) : WINDOW_HOURS;
  const needed = Number(process.env.PROMO_WORDS) > 0 ? Math.floor(Number(process.env.PROMO_WORDS)) : 10;
  const whatsapp = String(process.env.PROMO_WHATSAPP || '2349075435559').replace(/\D+/g, '');
  const off = process.env.PROMO_ENABLED === '0' || !Number.isFinite(start);
  return { off, start, end: start + hours * 3600000, needed, whatsapp, gb: Number(process.env.PROMO_GB) > 0 ? Number(process.env.PROMO_GB) : 3 };
}

// Pure rules, so they can be tested without a database.
export function promoState({ cfg, now, createdAt, words }) {
  const active = !cfg.off && now >= cfg.start && now < cfg.end;
  const signedIn = createdAt != null;
  const eligible = signedIn && !cfg.off && createdAt >= cfg.start && createdAt < cfg.end;
  const done = eligible && words >= cfg.needed;
  return { active, signedIn, eligible, done, words: eligible ? Math.min(words, cfg.needed) : 0 };
}

export function whatsappLink(cfg, user) {
  const text = `Hello, I am ${user.name} (${user.email}). I joined Tiv People and added ${cfg.needed} Tiv words. Please send my ${cfg.gb}GB data reward. My phone number is: `;
  return `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`;
}
