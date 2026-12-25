import Entry from '../models/Entry.js';
import { tokenize, norm } from './normalize.js';

const STOP = new Set([
  'the','and','you','your','are','how','for','not','what','can','this','that','with','who','why','from','have','has','was','will',
  'tell','say','does','did','word','words','mean','means','meaning','translate','english','sentence','know',
]);
const SKIP = new Set(['tiv']); // appears in almost every question, so it says nothing about scope

const plain = (s) => norm(s).replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

// The whole dictionary is kept in memory for a minute (it is small), so matching can use phrases too.
let cache = { at: 0, rows: [] };
export const clearDictionaryCache = () => { cache.at = 0; };
export async function allRows() {
  if (cache.rows.length && Date.now() - cache.at < 60000) return cache.rows;
  const docs = await Entry.find().select('tiv english verified kTiv kEn tivWords enWords').lean();
  cache = { at: Date.now(), rows: docs.map((d) => ({ ...d, mainEn: plain(d.kEn.split(' (')[0]) })) };
  return cache.rows;
}

// Returns the best matches and topScore. topScore >= 3 means the question is inside the dictionary's scope.
export async function retrieve(text, limit = 15) {
  const tokens = tokenize(text).filter((t) => !SKIP.has(t));
  const msg = ` ${plain(text)} `;
  const scored = [];
  for (const d of await allRows()) {
    let score = 0;
    for (const t of tokens) {
      const common = STOP.has(t); // common English words must not match Tiv words that happen to look the same ("you")
      if (t === d.kTiv && !common) score += 10;
      else if (!common && d.tivWords.length > 1 && t.length >= 3 && d.tivWords.includes(t)) score += 5;
      else if (!common && t.length >= 3 && d.kTiv.startsWith(t)) score += 4;
      if (t.length >= 3 && !STOP.has(t) && d.enWords.includes(t)) score += 3;
    }
    if (d.mainEn.includes(' ') && msg.includes(` ${d.mainEn} `)) score += 8; // whole English phrase, e.g. "good morning"
    if (score > 0) scored.push({ d, score: score + (d.verified ? 1 : 0) });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);
  return { entries: top.map((s) => s.d), topScore: top[0]?.score ?? 0 };
}
