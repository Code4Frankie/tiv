export function dictionaryReply(entries, max = 8) {
  if (!entries.length) return 'I could not find that in my dictionary yet.';
  const lines = entries.slice(0, max).map((e) => `\u2022 ${e.tiv} = ${e.english}${e.verified ? ' (checked)' : ''}`);
  return `From the dictionary:\n${lines.join('\n')}`;
}
