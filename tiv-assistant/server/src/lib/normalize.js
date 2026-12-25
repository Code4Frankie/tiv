// Lowercase and strip tone marks/diacritics so "ngù" matches "ngu".
export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').trim();

export const tokenize = (s) => [...new Set((norm(s).match(/[\p{L}']+/gu) || []).filter((w) => w.length >= 2))];

export function entryFields({ tiv, english, pos = '', source = '', verified = false }) {
  const kTiv = norm(tiv);
  const kEn = norm(english);
  return {
    tiv: String(tiv).trim(),
    english: String(english).trim(),
    pos,
    source,
    verified: !!verified,
    kTiv,
    kEn,
    tivWords: kTiv.split(/[^\p{L}'-]+/u).filter(Boolean),
    enWords: kEn.split(/[^\p{L}']+/u).filter(Boolean),
  };
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
