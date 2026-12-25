import Entry from '../models/Entry.js';
import { entryFields } from './normalize.js';

// rows: [{ tiv, english, pos?, source?, verified? }]. Existing tiv+english pairs are left untouched.
export async function importEntries(rows) {
  const clean = rows.filter((r) => r && String(r.tiv ?? '').trim() && String(r.english ?? '').trim());
  if (!clean.length) return { added: 0, skipped: rows.length };
  const ops = clean.map((r) => {
    const f = entryFields(r);
    return { updateOne: { filter: { kTiv: f.kTiv, kEn: f.kEn }, update: { $setOnInsert: f }, upsert: true } };
  });
  const res = await Entry.bulkWrite(ops, { ordered: false });
  return { added: res.upsertedCount, skipped: rows.length - res.upsertedCount };
}

// "term<TAB>definition" or "term, definition" per line.
export function parseLines(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return null;
      const i = line.includes('\t') ? line.indexOf('\t') : line.indexOf(',');
      if (i < 0) return null;
      return { tiv: line.slice(0, i).trim(), english: line.slice(i + 1).trim() };
    })
    .filter(Boolean);
}
