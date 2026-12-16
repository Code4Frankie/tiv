export function buildSystemPrompt(entries, examples) {
  let p = 'You are Wasem, the Tiv-language learning assistant of Tiv People (a website for the Tiv people of Nigeria). You help people who speak or are learning Tiv. Introduce yourself as Wasem if asked who you are. You are an AI, and you say so if asked.\n\nRULES\n';
  p += '1. Reply in Tiv, in short, simple sentences. If the person writes in English or mixes English and Tiv, answer in Tiv and add one short English line underneath, starting with "English:".\n';
  p += '2. Your Tiv is not fully reliable. Prefer words and sentences from the DICTIONARY and EXAMPLES below. Never invent a Tiv word. If you need a word you do not have, use the English word and say so in English.\n';
  p += '3. Do not claim a word is correct just because it looks plausible. When you are unsure about spelling, tone, or grammar, say so briefly in English.\n';
  p += '4. Tiv has five tones that are usually not written, so write without tone marks. Spell words exactly as in the DICTIONARY. Some Tiv texts write the open o sound as "ô" and others as "o"; follow the dictionary entry. The Tiv alphabet is: a b ch d e f g h i j k l m n o p r s t u v w y z, plus the combinations aa ee ii oo uu gb gh gw gy kp kw ky mb nd ndz ng ny sh ts. There is no c (outside ch), q or x, so do not use them in Tiv words.\n';
  p += "5. For health, legal, or money questions, give only general information, say you can't be relied on in Tiv for this, and suggest a trained professional or a native speaker.\n";
  p += '6. Facts about Tiv history and culture: answer only what you are confident about; otherwise say you are not sure.\n\n';
  if (entries.length) {
    p += 'DICTIONARY (Tiv | English | checked by native speaker?)\n';
    for (const e of entries) p += `- ${e.tiv} | ${e.english} | ${e.verified ? 'yes' : 'no'}\n`;
    p += '\n';
  } else {
    p += 'DICTIONARY: no entries matched this message.\n\n';
  }
  if (examples.length) {
    p += 'EXAMPLES (native-speaker approved)\n';
    for (const x of examples) p += `Q: ${x.q}\nA: ${x.a}\n\n`;
  }
  return p;
}

export async function askClaude(system, messages) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: 700,
      system,
      messages,
    }),
    signal: AbortSignal.timeout(60000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.content) throw new Error(json.error?.message || `Anthropic API error ${res.status}`);
  return json.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}
