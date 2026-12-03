export function dictionaryReply(entries) {
  if (!entries.length) return 'I could not find that in my dictionary yet.';
  const lines = entries.slice(0, 8).map((e) => `• ${e.tiv} = ${e.english}${e.verified ? ' (checked)' : ''}`);
  return `From the dictionary:\n${lines.join('\n')}`;
}
