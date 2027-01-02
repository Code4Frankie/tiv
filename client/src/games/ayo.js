// Aterataa kaa (Ayo): 12 pits, 4 seeds each, seeds go round counter-clockwise.
// Pits 0-5 belong to player 0 (bottom row, left to right). Pits 6-11 belong to player 1 (top row, right to left).
// Rules used: capture 2 or 3 on the last pit when it is on the other side, and keep taking backwards while it stays 2 or 3;
// a capture that would take ALL the other side's seeds is not made; you must give seeds to an empty opponent if you can;
// first to 25 wins; if a player cannot move, each player keeps the seeds left on their own side.
export const WIN = 25;
export const owner = (i) => (i < 6 ? 0 : 1);

export const newGame = () => ({ pits: Array(12).fill(4), store: [0, 0], turn: 0, over: false, winner: null, moves: 0 });

export function sow(pits, i) {
  const p = pits.slice();
  let n = p[i];
  p[i] = 0;
  let k = i;
  while (n > 0) {
    k = (k + 1) % 12;
    if (k === i) continue; // the starting pit is skipped on a long lap
    p[k]++; n--;
  }
  return { pits: p, last: k };
}

function capture(pits, last, player) {
  const p = pits.slice();
  if (owner(last) === player) return { pits: p, got: 0 };
  let k = last, got = 0;
  const taken = [];
  while (owner(k) !== player && (p[k] === 2 || p[k] === 3)) { taken.push(k); got += p[k]; k = (k + 11) % 12; }
  const left = p.reduce((s, v, j) => s + (owner(j) !== player ? v : 0), 0);
  if (got === 0 || got === left) return { pits: p, got: 0 }; // grand slam: no capture
  taken.forEach((j) => { p[j] = 0; });
  return { pits: p, got };
}

const sideSum = (pits, who) => pits.reduce((s, v, j) => s + (owner(j) === who ? v : 0), 0);

export function legalMoves(g) {
  const me = g.turn, mine = [];
  for (let i = me * 6; i < me * 6 + 6; i++) if (g.pits[i] > 0) mine.push(i);
  if (sideSum(g.pits, 1 - me) > 0) return mine;
  return mine.filter((i) => sideSum(sow(g.pits, i).pits, 1 - me) > 0); // must feed the empty side
}

export function play(g, i) {
  if (g.over || !legalMoves(g).includes(i)) return null;
  const me = g.turn;
  const s = sow(g.pits, i);
  const c = capture(s.pits, s.last, me);
  const next = { pits: c.pits, store: g.store.slice(), turn: 1 - me, over: false, winner: null, moves: g.moves + 1 };
  next.store[me] += c.got;
  const res = { state: next, captured: c.got, last: s.last, from: i };
  finish(next);
  return res;
}

function finish(g) {
  const end = () => { g.over = true; g.winner = g.store[0] > g.store[1] ? 0 : g.store[1] > g.store[0] ? 1 : -1; };
  if (g.store[0] >= WIN || g.store[1] >= WIN) return end();
  if (legalMoves(g).length === 0) { // the player to move is stuck: each player keeps the seeds left on their own side
    g.store[0] += sideSum(g.pits, 0); g.store[1] += sideSum(g.pits, 1); g.pits = Array(12).fill(0); return end();
  }
  if (g.moves >= 300) { g.store[0] += sideSum(g.pits, 0); g.store[1] += sideSum(g.pits, 1); g.pits = Array(12).fill(0); end(); }
}

// ----- computer player -----
const evalFor = (g, who) => (g.store[who] - g.store[1 - who]) * 10 + (sideSum(g.pits, who) - sideSum(g.pits, 1 - who)) * 0.3;
function search(g, depth, a, b, who) {
  if (g.over) return g.winner === who ? 1000 : g.winner === -1 ? 0 : -1000;
  if (depth === 0) return evalFor(g, who);
  const ms = legalMoves(g);
  if (g.turn === who) { let best = -Infinity; for (const m of ms) { best = Math.max(best, search(play(g, m).state, depth - 1, a, b, who)); a = Math.max(a, best); if (a >= b) break; } return best; }
  let best = Infinity; for (const m of ms) { best = Math.min(best, search(play(g, m).state, depth - 1, a, b, who)); b = Math.min(b, best); if (a >= b) break; } return best;
}
export function bestMove(g, level = 'medium') {
  const ms = legalMoves(g); if (!ms.length) return null;
  if (level === 'easy') { // mostly random, but takes a capture when it sees one
    const caps = ms.filter((m) => play(g, m).captured > 0);
    const pool = caps.length && Math.random() < 0.6 ? caps : ms; return pool[Math.floor(Math.random() * pool.length)];
  }
  const depth = level === 'hard' ? 6 : 4; let best = ms[0], bv = -Infinity;
  for (const m of ms) { const v = search(play(g, m).state, depth - 1, -Infinity, Infinity, g.turn) + Math.random() * 0.01; if (v > bv) { bv = v; best = m; } }
  return best;
}
