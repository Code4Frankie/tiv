// Decides what happens to the pending suggestions for ONE Tiv word. Pure function, easy to test.
// group: [{ id, count, createdAt (ms) }]
export function planSweep(group, cfg, now = Date.now()) {
  const sorted = [...group].sort((a, b) => b.count - a.count || a.createdAt - b.createdAt);
  const accept = sorted.filter((c) => c.count >= cfg.acceptAt).map((c) => c.id);
  const top = sorted[0]?.count ?? 0;
  const reject = [];
  const expire = [];
  for (const c of sorted) {
    if (accept.includes(c.id)) continue;
    if (accept.length && c.count * 2 <= top) reject.push(c.id); // outvoted: at most half the leader's matches
    else if (now - c.createdAt > cfg.expireDays * 86400000) expire.push(c.id); // never got enough matches
  }
  return { accept, reject, expire };
}
