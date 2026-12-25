// Pure rules for the family trees (no database), so they are easy to test.
const URLISH = /(https?:\/\/|www\.|\b[\w-]+\.(com|net|org|ng|io|info|co|me|xyz|app)\b|@)/i;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const squash = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
export const THIS_YEAR = () => new Date().getFullYear();

export function checkName(raw, what = 'name') {
  const v = squash(raw);
  if (v.length < 2 || v.length > 80) return { error: `Write the ${what} (2 to 80 characters).` };
  if (CONTROL.test(v) || URLISH.test(v)) return { error: `The ${what} cannot contain links or email addresses.` };
  if (!/^[\p{L}\p{M}'\u2019.\- ]+$/u.test(v)) return { error: `The ${what} can only have letters, spaces, hyphens, dots and apostrophes.` };
  return { value: v };
}

export function checkYear(raw, what = 'year') {
  if (raw === '' || raw === null || raw === undefined) return { value: null };
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1000 || n > THIS_YEAR()) return { error: `The ${what} must be a year between 1000 and ${THIS_YEAR()}.` };
  return { value: n };
}

export function checkBio(raw) {
  const v = String(raw ?? '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (v.length > 600) return { error: 'The note can have up to 600 characters.' };
  if (CONTROL.test(v) || URLISH.test(v)) return { error: 'The note cannot contain links or email addresses.' };
  return { value: v };
}

// The short message sent with a request to join.
export function checkNote(raw) {
  const v = squash(raw);
  if (v.length > 200) return { error: 'The message can have up to 200 characters.' };
  if (CONTROL.test(v) || URLISH.test(v)) return { error: 'The message cannot contain links or email addresses.' };
  return { value: v };
}

// Validates the details of a person (used for adding and editing).
export function checkPersonInput(b = {}) {
  const n = checkName(b.fullName, 'full name'); if (n.error) return n;
  if (!['male', 'female'].includes(b.gender)) return { error: 'Choose male or female.' };
  const by = checkYear(b.birthYear, 'birth year'); if (by.error) return by;
  const dy = checkYear(b.deathYear, 'death year'); if (dy.error) return dy;
  const bio = checkBio(b.bio); if (bio.error) return bio;
  const deceased = !!b.deceased || dy.value !== null;
  if (by.value && dy.value && dy.value < by.value) return { error: 'The death year cannot be before the birth year.' };
  return { value: { fullName: n.value, gender: b.gender, birthYear: by.value, deathYear: dy.value, deceased, bio: bio.value } };
}

// Signed-out visitors see the name of a living person, but not their birth year or note.
export function maskPerson(p, signedIn) {
  const base = { id: String(p._id), fullName: p.fullName, gender: p.gender, relation: p.relation, fatherId: p.fatherId ? String(p.fatherId) : null, motherId: p.motherId ? String(p.motherId) : null, spouseOf: p.spouseOf ? String(p.spouseOf) : null, deceased: !!p.deceased, addedByName: p.addedByName || '' };
  if (signedIn || p.deceased) return { ...base, birthYear: p.birthYear ?? null, deathYear: p.deathYear ?? null, bio: p.bio || '' };
  return { ...base, birthYear: null, deathYear: null, bio: '', hidden: true };
}

// A man's branch: him, his wives and every descendant (and their wives). Returns a Set of id strings.
export function collectBranch(people, id) {
  const out = new Set([String(id)]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of people) {
      const pid = String(p._id ?? p.id);
      if (out.has(pid)) continue;
      const f = p.fatherId && String(p.fatherId); const s = p.spouseOf && String(p.spouseOf);
      if ((f && out.has(f)) || (s && out.has(s))) { out.add(pid); grew = true; }
    }
  }
  return out;
}

export function slugify(s) {
  return squash(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'family';
}

const same = (a, b) => !!a && !!b && String(a) === String(b);
export const canManageTree = (user, tree) => !!user && (user.role === 'admin' || same(tree.ownerId, user._id));
export const canEditPerson = (user, person, tree) => !!user && (canManageTree(user, tree) || same(person.addedBy, user._id));
