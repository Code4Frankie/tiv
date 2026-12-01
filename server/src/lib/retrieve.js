import Entry from '../models/Entry.js';
import { tokenize, escapeRegex } from './normalize.js';

const STOP = new Set(['the','and','you','your','are','how','for','not','what','can','this','that','with','who','why','from','have','has','was','will','tell','say','does','did']);

// Exact Tiv headword > word inside a Tiv phrase > Tiv prefix > English word match.
export async function retrieve(text, limit = 15) {
  const tokens = tokenize(text);
  if (!tokens.length) return [];
  const long = tokens.filter((t) => t.length >= 3);
  const enTokens = long.filter((t) => !STOP.has(t));

  const or = [{ kTiv: { $in: tokens } }, { tivWords: { $in: tokens } }];
  if (enTokens.length) or.push({ enWords: { $in: enTokens } });
  for (const t of long) or.push({ kTiv: new RegExp('^' + escapeRegex(t)) });

  const docs = await Entry.find({ $or: or }).limit(200).lean();
  const scored = docs.map((d) => {
    let score = 0;
    for (const t of tokens) {
      if (t === d.kTiv) score += 10;
      else if (d.tivWords.length > 1 && t.length >= 3 && d.tivWords.includes(t)) score += 5;
      else if (t.length >= 3 && d.kTiv.startsWith(t)) score += 4;
      if (t.length >= 3 && !STOP.has(t) && d.enWords.includes(t)) score += 3;
    }
    return { d, score: score + (d.verified ? 1 : 0) };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.d);
}
