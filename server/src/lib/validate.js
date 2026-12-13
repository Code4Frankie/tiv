// Text checks for suggested words and discussion posts.
const URL_OR_EMAIL = /(https?:\/\/|www\.|\b[\w.+-]+@[\w-]+\.[a-z]{2,})/i;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const clean = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

export function checkWord(rawTiv, rawEnglish) {
  const tiv = clean(rawTiv);
  const english = clean(rawEnglish);
  if (!tiv || tiv.length > 60) return { error: 'Write the Tiv word or phrase (up to 60 characters).' };
  if (!/^[\p{L}\p{M}'\u2019\- ]+$/u.test(tiv)) return { error: 'The Tiv word can only have letters, spaces, hyphens and apostrophes.' };
  if (!english || english.length > 120) return { error: 'Write the meaning in English (up to 120 characters).' };
  if (CONTROL.test(english) || URL_OR_EMAIL.test(english)) return { error: 'The meaning cannot contain links or email addresses.' };
  if (!/^[\p{L}\p{M}\p{N}'\u2019\-,.;:/()? ]+$/u.test(english)) return { error: 'The meaning has characters that are not allowed.' };
  return { tiv, english };
}

export function checkPost({ title, body, name }, isTopic) {
  const t = clean(title);
  const b = String(body ?? '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const n = clean(name).slice(0, 30);
  if (isTopic && (t.length < 3 || t.length > 120)) return { error: 'Give the topic a title of 3 to 120 characters.' };
  if (b.length < 1 || b.length > 2000) return { error: 'Write a message of up to 2000 characters.' };
  if (CONTROL.test(b) || CONTROL.test(t) || CONTROL.test(n)) return { error: 'The text has characters that are not allowed.' };
  if (URL_OR_EMAIL.test(`${t} ${b} ${n}`)) return { error: 'Links and email addresses are not allowed yet.' };
  return { title: t, body: b, name: n };
}

// Reads the first bytes of an upload to confirm it really is a photo or audio file.
export function sniffMedia(buf) {
  const b = buf;
  const is = (i, str) => b.length >= i + str.length && b.toString('latin1', i, i + str.length) === str;
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'image', mime: 'image/jpeg' };
  if (is(1, 'PNG')) return { kind: 'image', mime: 'image/png' };
  if (is(0, 'GIF8')) return { kind: 'image', mime: 'image/gif' };
  if (is(0, 'RIFF') && is(8, 'WEBP')) return { kind: 'image', mime: 'image/webp' };
  if (is(0, 'RIFF') && is(8, 'WAVE')) return { kind: 'audio', mime: 'audio/wav' };
  if (is(0, 'OggS')) return { kind: 'audio', mime: 'audio/ogg' };
  if (is(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { kind: 'audio', mime: 'audio/mpeg' };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: 'audio', mime: 'audio/webm' };
  if (is(4, 'ftyp')) return { kind: 'audio', mime: 'audio/mp4' };
  return null;
}
