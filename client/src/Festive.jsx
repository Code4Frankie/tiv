import { useEffect, useState } from 'react';

// Christmas decorations drift down the page, then disappear by themselves.
// They show from 1 December 2026 and are gone from 16 January 2027 (midnight in Nigeria, UTC+1).
export const FESTIVE_START = Date.parse('2026-12-01T00:00:00+01:00');
export const FESTIVE_END = Date.parse('2027-01-16T00:00:00+01:00');
export const festiveActive = (now = Date.now()) => now >= FESTIVE_START && now < FESTIVE_END;

const SAVED = 'tiv-festive-hidden';
const read = () => { try { return window.localStorage.getItem(SAVED) === '1'; } catch { return false; } };
const write = (v) => { try { window.localStorage.setItem(SAVED, v ? '1' : '0'); } catch { /* private mode: it just will not be remembered */ } };

function Flower() {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g transform="translate(32 32)">
        {[20, 110, 200, 290].map((a) => <ellipse key={a} cx="0" cy="-20" rx="5" ry="11" fill="#1F6B3A" transform={`rotate(${a})`} />)}
        {petals.map((a) => <ellipse key={a} cx="0" cy="-14" rx="7" ry="15" fill="#B3261E" transform={`rotate(${a})`} />)}
        {petals.map((a) => <ellipse key={`b${a}`} cx="0" cy="-10" rx="4.5" ry="9" fill="#D84B3F" transform={`rotate(${a + 22.5})`} />)}
        <circle r="6" fill="#E3B864" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-3" r="1.3" fill="#8A5A12" transform={`rotate(${a})`} />)}
      </g>
    </svg>
  );
}

function Gift({ box, lid, ribbon }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="28" width="44" height="31" rx="3" fill={box} />
      <rect x="7" y="21" width="50" height="11" rx="3" fill={lid} />
      <rect x="28" y="21" width="8" height="38" fill={ribbon} />
      <path d="M32 19 C 22 4, 10 12, 20 18 Z" fill="none" stroke={ribbon} strokeWidth="4" strokeLinejoin="round" />
      <path d="M32 19 C 42 4, 54 12, 44 18 Z" fill="none" stroke={ribbon} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="19" r="4" fill={ribbon} />
    </svg>
  );
}

function Ribbon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 32 L17 59 L28 52 L32 61 Z" fill="#D84B3F" />
      <path d="M32 32 L47 59 L36 52 L32 61 Z" fill="#B3261E" />
      <path d="M32 32 C 14 6, 0 22, 14 31 C 21 35, 28 35, 32 32 Z" fill="#B3261E" />
      <path d="M32 32 C 50 6, 64 22, 50 31 C 43 35, 36 35, 32 32 Z" fill="#D84B3F" />
      <circle cx="32" cy="32" r="5.5" fill="#E3B864" />
    </svg>
  );
}

// left (%), size (px), seconds to fall, seconds of delay (negative = already on its way), sideways drift (px), spin (deg)
const ITEMS = [
  ['flower', 4, 46, 24, -3, 40, 80], ['gift-red', 14, 50, 28, -17, -30, -40], ['ribbon', 23, 40, 21, -9, 50, 160],
  ['gift-green', 33, 44, 26, -22, 30, 50], ['flower', 42, 58, 30, -12, -50, 90], ['ribbon', 51, 36, 19, -5, 40, -140],
  ['gift-gold', 60, 48, 27, -25, -40, 60], ['flower', 69, 40, 23, -15, 30, -70], ['gift-red', 77, 54, 29, -8, 50, 45],
  ['ribbon', 85, 44, 22, -19, -40, 150], ['gift-green', 92, 42, 25, -2, 30, -50], ['flower', 96, 50, 31, -27, -30, 100],
  ['gift-gold', 28, 36, 20, -14, 40, 70], ['ribbon', 65, 38, 24, -29, -30, 120],
];

function Piece({ kind }) {
  if (kind === 'flower') return <Flower />;
  if (kind === 'ribbon') return <Ribbon />;
  if (kind === 'gift-green') return <Gift box="#1F6B3A" lid="#2E8B57" ribbon="#E3B864" />;
  if (kind === 'gift-gold') return <Gift box="#C99A3E" lid="#E3B864" ribbon="#B3261E" />;
  return <Gift box="#B3261E" lid="#D84B3F" ribbon="#E3B864" />;
}

export default function Festive() {
  const [on, setOn] = useState(() => festiveActive());
  const [hidden, setHidden] = useState(read);

  // If the page is still open when the season ends, take the decorations away then.
  useEffect(() => {
    if (!on) return undefined;
    const left = FESTIVE_END - Date.now();
    if (left <= 0) { setOn(false); return undefined; }
    if (left > 2 ** 31 - 1) return undefined;
    const t = setTimeout(() => setOn(false), left);
    return () => clearTimeout(t);
  }, [on]);

  if (!on) return null;
  const toggle = () => setHidden((h) => { write(!h); return !h; });
  return (
    <>
      {!hidden && (
        <div className="festive" aria-hidden="true" data-testid="festive">
          {ITEMS.map(([kind, left, size, dur, delay, dx, spin], i) => (
            <span key={i} className="fx" style={{ left: `${left}%`, width: size, height: size, '--dur': `${dur}s`, '--delay': `${delay}s`, '--dx': `${dx}px`, '--spin': `${spin}deg` }}>
              <span className="fx-in" style={{ '--sway': `${dur / 3}s` }}><Piece kind={kind} /></span>
            </span>
          ))}
        </div>
      )}
      <button type="button" className="festive-toggle" onClick={toggle} aria-pressed={!hidden}>
        {hidden ? 'Show festive decorations' : 'Hide decorations'}
      </button>
    </>
  );
}
