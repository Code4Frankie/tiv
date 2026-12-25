// Helpers for drawing a family tree from a flat list of people.
export function buildIndex(people) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const kids = new Map(); const wives = new Map();
  for (const p of people) {
    if (p.relation === 'spouse' && p.spouseOf) { if (!wives.has(p.spouseOf)) wives.set(p.spouseOf, []); wives.get(p.spouseOf).push(p); }
    else if (p.fatherId) { if (!kids.has(p.fatherId)) kids.set(p.fatherId, []); kids.get(p.fatherId).push(p); }
  }
  return { byId, kids, wives };
}

// How many descendants (children, grandchildren ...) a man has.
export function branchSize(ix, id) {
  let n = 0;
  const walk = (x) => { for (const c of ix.kids.get(x) || []) { n += 1; walk(c.id); } };
  walk(id);
  return n;
}

// The number of generations from the founder down (the founder alone is 1).
export function generations(ix, rootId) {
  const depth = (id) => 1 + Math.max(0, ...(ix.kids.get(id) || []).map((c) => depth(c.id)));
  return depth(rootId);
}

// The chain of fathers from the founder to this person (a wife is shown under her husband).
export function pathTo(ix, id) {
  const out = [];
  let p = ix.byId.get(id);
  if (p?.relation === 'spouse') { out.unshift(p.id); p = ix.byId.get(p.spouseOf); }
  while (p) { out.unshift(p.id); p = p.fatherId ? ix.byId.get(p.fatherId) : null; }
  return out;
}

const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function search(people, q) {
  const k = fold(q).trim();
  if (k.length < 2) return [];
  return people.filter((p) => fold(p.fullName).includes(k));
}

export function lifeSpan(p) {
  if (p.hidden) return '';
  if (p.birthYear && p.deathYear) return `${p.birthYear}\u2013${p.deathYear}`;
  if (p.birthYear) return p.deceased ? `${p.birthYear}\u2013` : `b. ${p.birthYear}`;
  if (p.deathYear) return `d. ${p.deathYear}`;
  return '';
}
