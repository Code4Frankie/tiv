// Daa (draughts): 8x8 board, 12 pieces each. Player 0 (light, bottom) moves first and moves up the board.
// Rules used: pieces move diagonally one step forward; you MUST capture when you can, and keep jumping in the same turn;
// ordinary pieces capture forward only; a piece reaching the far row becomes a king (moves and captures both ways, one square at a time).
// You lose when you have no piece left or cannot move.
// Board cells: null | { p: 0|1, k: boolean }. Square (r, c) is playable when (r + c) is odd. Row 0 is the top.
export const newGame = () => {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) { if (r < 3) b[r][c] = { p: 1, k: false }; else if (r > 4) b[r][c] = { p: 0, k: false }; }
  return { board: b, turn: 0, over: false, winner: null, noCapture: 0 };
};
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const dirs = (pc) => (pc.k ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : pc.p === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
const clone = (b) => b.map((row) => row.map((x) => (x ? { ...x } : null)));

function jumps(b, r, c, pc, path, caps) {
  const out = [];
  for (const [dr, dc] of dirs(pc)) {
    const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
    if (!inb(lr, lc) || b[lr][lc]) continue;
    const mid = b[mr][mc];
    if (!mid || mid.p === pc.p || caps.some(([x, y]) => x === mr && y === mc)) continue;
    const np = [...path, [lr, lc]], nc = [...caps, [mr, mc]];
    const crowns = !pc.k && ((pc.p === 0 && lr === 0) || (pc.p === 1 && lr === 7));
    const more = crowns ? [] : jumps(b, lr, lc, pc, np, nc); // a piece that is crowned stops
    if (more.length) out.push(...more); else out.push({ path: np, caps: nc });
  }
  return out;
}

export function legalMoves(g) {
  const b = g.board, caps = [], steps = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const pc = b[r][c]; if (!pc || pc.p !== g.turn) continue;
    // take the moving piece off the board while jumping so it cannot jump over itself
    const tmp = clone(b); tmp[r][c] = null;
    for (const m of jumps(tmp, r, c, pc, [[r, c]], [])) caps.push(m);
    for (const [dr, dc] of dirs(pc)) { const nr = r + dr, nc = c + dc; if (inb(nr, nc) && !b[nr][nc]) steps.push({ path: [[r, c], [nr, nc]], caps: [] }); }
  }
  return caps.length ? caps : steps; // capturing is compulsory
}

export function apply(g, m) {
  const b = clone(g.board), [sr, sc] = m.path[0], [er, ec] = m.path[m.path.length - 1];
  const pc = b[sr][sc]; b[sr][sc] = null; m.caps.forEach(([r, c]) => { b[r][c] = null; });
  if (!pc.k && ((pc.p === 0 && er === 0) || (pc.p === 1 && er === 7))) pc.k = true;
  b[er][ec] = pc;
  const wasKing = g.board[sr][sc].k;
  const next = { board: b, turn: 1 - g.turn, over: false, winner: null, noCapture: m.caps.length ? 0 : (wasKing ? g.noCapture + 1 : 0) };
  if (!legalMoves(next).length) { next.over = true; next.winner = g.turn; }
  else if (next.noCapture >= 40) { next.over = true; next.winner = -1; } // only kings shuffling for 40 moves: a draw
  return next;
}

export function play(g, path) { // path: list of [r,c] from the piece to where it lands
  const m = legalMoves(g).find((x) => x.path.length === path.length && x.path.every(([r, c], i) => r === path[i][0] && c === path[i][1]));
  return m ? { state: apply(g, m), move: m } : null;
}

const val = (g, who) => { let s = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = g.board[r][c]; if (!x) continue; const adv = x.p === 0 ? 7 - r : r; const v = x.k ? 3.2 : 1 + adv * 0.06; s += x.p === who ? v : -v; } return s; };
function search(g, d, a, b, who) {
  if (g.over) return g.winner === who ? 1000 + d : g.winner === -1 ? 0 : -1000 - d;
  if (d === 0) return val(g, who);
  const ms = legalMoves(g);
  if (g.turn === who) { let best = -Infinity; for (const m of ms) { best = Math.max(best, search(apply(g, m), d - 1, a, b, who)); a = Math.max(a, best); if (a >= b) break; } return best; }
  let best = Infinity; for (const m of ms) { best = Math.min(best, search(apply(g, m), d - 1, a, b, who)); b = Math.min(b, best); if (a >= b) break; } return best;
}
export function bestMove(g, level = 'medium') {
  const ms = legalMoves(g); if (!ms.length) return null;
  if (level === 'easy') return ms[Math.floor(Math.random() * ms.length)];
  const depth = level === 'hard' ? 6 : 4; let best = ms[0], bv = -Infinity;
  for (const m of ms) { const v = search(apply(g, m), depth - 1, -Infinity, Infinity, g.turn) + Math.random() * 0.01; if (v > bv) { bv = v; best = m; } }
  return best;
}
