import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from './router.jsx';
import * as Ayo from './games/ayo.js';
import * as Daa from './games/daa.js';

const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];

function Setup({ mode, setMode, level, setLevel, onNew }) {
  return (
    <div className="gm-setup">
      <div className="field"><label htmlFor="gm-mode">Play against</label>
        <select id="gm-mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="cpu">The computer</option><option value="two">A friend (same phone)</option>
        </select></div>
      {mode === 'cpu' && (
        <div className="field"><label htmlFor="gm-level">Level</label>
          <select id="gm-level" value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select></div>
      )}
      <button type="button" className="btn" onClick={onNew}>New game</button>
    </div>
  );
}

// ---------------------------------------------------------------- Games home
export function GamesHome() {
  return (
    <main id="main" className="wrap gm-home">
      <h1>Tiv board games</h1>
      <p className="lead">Two games played in Tiv homes for generations. Play the computer or a friend. It is free, with no sign-up.</p>
      <div className="gm-cards">
        <Link to="/games/ayo" className="gm-card">
          <div className="gm-card-art ayo" aria-hidden="true">{[4, 4, 4, 4, 4, 4].map((n, i) => <i key={i}>{n}</i>)}</div>
          <h2>Aterataa kaa</h2>
          <p>The seed-sowing game (Ayo). Sow seeds round the board and capture your opponent's. First to 25 wins.</p>
          <span className="btn primary">Play Aterataa kaa</span>
        </Link>
        <Link to="/games/daa" className="gm-card">
          <div className="gm-card-art daa" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} className={`${(Math.floor(i / 4) + i) % 2 ? 'd' : ''} ${i % 8 === 1 ? 'p0' : i % 8 === 6 ? 'p1' : ''}`} />)}</div>
          <h2>Daa</h2>
          <p>Draughts on an 8 by 8 board. Jump your opponent's pieces, crown your kings, and leave them with no move.</p>
          <span className="btn primary">Play Daa</span>
        </Link>
      </div>
      <p className="gm-note">Rules differ from village to village. These are the common rules, written on each game page. If your family plays differently, tell us and we will add it.</p>
    </main>
  );
}

// ---------------------------------------------------------------- Aterataa kaa (Ayo)
const TOP = [11, 10, 9, 8, 7, 6];
const BOTTOM = [0, 1, 2, 3, 4, 5];

export function AyoGame() {
  const [mode, setMode] = useState('cpu');
  const [level, setLevel] = useState('medium');
  const [g, setG] = useState(Ayo.newGame());
  const [note, setNote] = useState('');
  const [last, setLast] = useState(null);
  const timer = useRef(null);
  const names = mode === 'cpu' ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
  const legal = useMemo(() => (g.over ? [] : Ayo.legalMoves(g)), [g]);
  const cpuTurn = mode === 'cpu' && g.turn === 1 && !g.over;

  const doMove = (i) => {
    const r = Ayo.play(g, i); if (!r) return;
    setLast({ from: r.from, to: r.last });
    setNote(r.captured ? `${names[g.turn]} captured ${r.captured} seed${r.captured > 1 ? 's' : ''}.` : `${names[g.turn]} played.`);
    setG(r.state);
  };
  useEffect(() => {
    if (!cpuTurn) return undefined;
    timer.current = setTimeout(() => { const m = Ayo.bestMove(g, level); if (m != null) doMove(m); }, 800);
    return () => clearTimeout(timer.current);
  }, [g, cpuTurn, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const restart = () => { clearTimeout(timer.current); setG(Ayo.newGame()); setNote(''); setLast(null); };
  useEffect(restart, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const pit = (i) => {
    const mine = Ayo.owner(i) === g.turn && legal.includes(i) && !cpuTurn;
    const n = g.pits[i];
    return (
      <button key={i} type="button" className={`gm-pit${mine ? ' can' : ''}${last && (last.to === i) ? ' last' : ''}${last && last.from === i ? ' from' : ''}`}
        disabled={!mine} onClick={() => doMove(i)} aria-label={`Pit ${i + 1}, ${n} seed${n === 1 ? '' : 's'}, ${Ayo.owner(i) === 0 ? names[0] : names[1]}${mine ? ', you can play this' : ''}`}>
        <span className="gm-seeds" aria-hidden="true">{Array.from({ length: Math.min(n, 14) }, (_, k) => <i key={k} style={{ '--a': `${k * 137}deg`, '--d': `${6 + (k % 4) * 5}px` }} />)}</span>
        <b>{n}</b>
      </button>
    );
  };

  let status;
  if (g.over) status = g.winner === -1 ? 'It is a draw.' : `${names[g.winner]} won ${g.store[g.winner]} to ${g.store[1 - g.winner]}!`;
  else if (cpuTurn) status = 'Computer is thinking...';
  else status = mode === 'cpu' ? 'Your turn. Tap one of your pits.' : `${names[g.turn]}, your turn.`;

  return (
    <main id="main" className="wrap gm-page">
      <p><Link to="/games">&larr; All games</Link></p>
      <h1>Aterataa kaa</h1>
      <Setup mode={mode} setMode={setMode} level={level} setLevel={setLevel} onNew={restart} />
      <div className="gm-score" aria-live="polite">
        <span className={g.turn === 1 && !g.over ? 'on' : ''}>{names[1]}: <b>{g.store[1]}</b></span>
        <span className={g.turn === 0 && !g.over ? 'on' : ''}>{names[0]}: <b>{g.store[0]}</b></span>
      </div>
      <div className="gm-ayo" role="group" aria-label="Aterataa kaa board">
        <div className="gm-row">{TOP.map(pit)}</div>
        <div className="gm-row">{BOTTOM.map(pit)}</div>
      </div>
      <p className={`gm-status${g.over ? ' over' : ''}`} role="status">{status} <span className="gm-small">{note}</span></p>
      {g.over && <button type="button" className="btn primary" onClick={restart}>Play again</button>}
      <details className="gm-rules"><summary>How to play</summary>
        <ul>
          <li>Each side has 6 pits with 4 seeds each. You own the bottom row, and seeds travel round the board to the right along the bottom and back to the left along the top.</li>
          <li>Tap one of your pits. Its seeds are dropped one by one into the next pits. On a long lap the starting pit is skipped.</li>
          <li>If your last seed lands in an opponent pit that now holds 2 or 3 seeds, you capture them. If the pit before it also holds 2 or 3, take those too, and keep going back.</li>
          <li>A capture that would take every seed your opponent has is not made.</li>
          <li>If your opponent has no seeds, you must play a move that gives them some.</li>
          <li>First to 25 seeds wins. If a player cannot move, each player keeps the seeds on their own side.</li>
        </ul></details>
    </main>
  );
}

// ---------------------------------------------------------------- Daa (draughts)
export function DaaGame() {
  const [mode, setMode] = useState('cpu');
  const [level, setLevel] = useState('medium');
  const [g, setG] = useState(Daa.newGame());
  const [path, setPath] = useState([]);
  const [last, setLast] = useState(null);
  const [note, setNote] = useState('');
  const timer = useRef(null);
  const names = mode === 'cpu' ? ['You', 'Computer'] : ['Light', 'Dark'];
  const cpuTurn = mode === 'cpu' && g.turn === 1 && !g.over;
  const moves = useMemo(() => (g.over ? [] : Daa.legalMoves(g)), [g]);
  const mustCapture = moves.length > 0 && moves[0].caps.length > 0;

  const fits = moves.filter((m) => path.every(([r, c], i) => m.path[i] && m.path[i][0] === r && m.path[i][1] === c));
  const starts = new Set(moves.map((m) => m.path[0].join()));
  const nexts = path.length ? new Set(fits.filter((m) => m.path.length > path.length).map((m) => m.path[path.length].join())) : new Set();

  const finish = (m) => {
    setLast({ from: m.path[0], to: m.path[m.path.length - 1] });
    setNote(`${names[g.turn]} ${m.caps.length ? `captured ${m.caps.length}` : 'moved'}.`);
    setG(Daa.apply(g, m)); setPath([]);
  };
  const click = (r, c) => {
    if (g.over || cpuTurn) return;
    const key = `${r},${c}`;
    if (path.length && nexts.has(key)) {
      const np = [...path, [r, c]];
      const done = moves.find((m) => m.path.length === np.length && m.path.every(([a, b], i) => a === np[i][0] && b === np[i][1]));
      if (done) finish(done); else setPath(np);
    } else if (starts.has(key)) setPath([[r, c]]);
    else setPath([]);
  };
  useEffect(() => {
    if (!cpuTurn) return undefined;
    timer.current = setTimeout(() => { const m = Daa.bestMove(g, level); if (m) finish(m); }, 800);
    return () => clearTimeout(timer.current);
  }, [g, cpuTurn, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const restart = () => { clearTimeout(timer.current); setG(Daa.newGame()); setPath([]); setLast(null); setNote(''); };
  useEffect(restart, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = [0, 0]; g.board.forEach((row) => row.forEach((x) => { if (x) counts[x.p]++; }));
  let status;
  if (g.over) status = g.winner === -1 ? 'It is a draw.' : `${names[g.winner]} won!`;
  else if (cpuTurn) status = 'Computer is thinking...';
  else status = mode === 'cpu' ? (mustCapture ? 'Your turn. You must jump.' : 'Your turn. Tap a piece, then a square.') : `${names[g.turn]}, your turn.${mustCapture ? ' You must jump.' : ''}`;

  const cells = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const dark = (r + c) % 2 === 1, pc = g.board[r][c], key = `${r},${c}`;
    const sel = path.length && path[0][0] === r && path[0][1] === c;
    const can = dark && !cpuTurn && !g.over && (starts.has(key) || nexts.has(key));
    const isLast = last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c));
    cells.push(
      <button key={key} type="button" disabled={!can} onClick={() => click(r, c)}
        className={`gm-sq ${dark ? 'dk' : 'lt'}${sel ? ' sel' : ''}${nexts.has(key) ? ' dest' : ''}${!path.length && starts.has(key) && !cpuTurn ? ' movable' : ''}${isLast ? ' lastsq' : ''}`}
        aria-label={`Row ${r + 1}, column ${c + 1}${pc ? `, ${pc.p === 0 ? 'light' : 'dark'} ${pc.k ? 'king' : 'piece'}` : dark ? ', empty' : ''}${nexts.has(key) ? ', move here' : ''}`}>
        {pc && <span className={`gm-pc p${pc.p}${pc.k ? ' k' : ''}`}>{pc.k ? '\u2605' : ''}</span>}
      </button>
    );
  }

  return (
    <main id="main" className="wrap gm-page">
      <p><Link to="/games">&larr; All games</Link></p>
      <h1>Daa</h1>
      <Setup mode={mode} setMode={setMode} level={level} setLevel={setLevel} onNew={restart} />
      <div className="gm-score" aria-live="polite">
        <span className={g.turn === 1 && !g.over ? 'on' : ''}>{names[1]} (dark): <b>{counts[1]}</b></span>
        <span className={g.turn === 0 && !g.over ? 'on' : ''}>{names[0]} (light): <b>{counts[0]}</b></span>
      </div>
      <div className="gm-daa" role="group" aria-label="Daa board">{cells}</div>
      <p className={`gm-status${g.over ? ' over' : ''}`} role="status">{status} <span className="gm-small">{note}</span></p>
      {g.over && <button type="button" className="btn primary" onClick={restart}>Play again</button>}
      <details className="gm-rules"><summary>How to play</summary>
        <ul>
          <li>Light pieces start at the bottom and move first. Pieces move one square diagonally forward onto an empty dark square.</li>
          <li>To capture, jump over an opponent piece next to you into the empty square behind it. Jumping is compulsory, and you must keep jumping if you can.</li>
          <li>Ordinary pieces jump forward only. Reach the far row and the piece becomes a king (a star). Kings move and jump in every direction, one square at a time.</li>
          <li>You win when your opponent has no piece left or no move.</li>
        </ul></details>
    </main>
  );
}
