import { useCallback, useEffect, useRef, useState } from 'react';
import { promo, words } from './api.js';
import { useAuth } from './auth.jsx';
import { Link } from './router.jsx';

const pad = (n) => String(n).padStart(2, '0');
export function leftText(ms) {
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return `${d > 0 ? `${d}d ` : ''}${pad(h)}h ${pad(m)}m ${pad(s % 60)}s`;
}
const seenKey = (u) => `tivPromoSeen:${u ? u.id : 'visitor'}`;
const read = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* fine */ } };

// New Year reward: sign up within the window, add the words, then message us on WhatsApp for the data.
export default function Promo() {
  const { user, ready } = useAuth();
  const [st, setSt] = useState(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('offer');
  const [offset, setOffset] = useState(0);
  const [tick, setTick] = useState(0);
  const [tiv, setTiv] = useState('');
  const [english, setEnglish] = useState('');
  const [msg, setMsg] = useState({ text: '', bad: false });
  const [busy, setBusy] = useState(false);
  const box = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await promo.get();
      setOffset(r.now - Date.now());
      setSt(r);
      return r;
    } catch { return null; }
  }, []);

  useEffect(() => {
    if (!ready) return;
    let live = true;
    (async () => {
      const r = await load();
      if (!live || !r || (r.signedIn ? !r.eligible : !r.active)) return;
      if (r.done) setStep('done'); else if (r.eligible) setStep('words'); else setStep('offer');
      if (!read(seenKey(user))) { setOpen(true); write(seenKey(user), '1'); }
    })();
    return () => { live = false; };
  }, [ready, user?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    box.current?.focus();
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  // Visitors see the offer; only members who joined during the offer see the claim steps. Older members see nothing.
  if (!st || (st.signedIn ? !st.eligible : !st.active)) return null;
  const left = leftText(st.endsAt - (Date.now() + offset));
  void tick;
  const needed = st.needed;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg({ text: '', bad: false });
    try {
      const r = await words.submit(tiv, english);
      const counted = r.status === 'added' || r.status === 'matched';
      setMsg({ text: r.message, bad: !counted });
      if (counted) { setTiv(''); setEnglish(''); }
      const n = await load();
      if (n?.done) setStep('done');
    } catch (err) { setMsg({ text: err.message, bad: true }); }
    setBusy(false);
  };

  const claim = () => setStep(st.done ? 'done' : 'words');
  const pct = Math.round((st.words / needed) * 100);

  return (
    <>
      <button type="button" className="promo-pill" onClick={() => { setStep(st.done ? 'done' : st.eligible ? 'words' : 'offer'); setOpen(true); }}>
        <b>{st.gb}GB</b> data reward
      </button>
      {open && (
        <div className="promo-back" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="promo" role="dialog" aria-modal="true" aria-labelledby="promo-h" tabIndex={-1} ref={box}>
            <button type="button" className="promo-x" onClick={() => setOpen(false)} aria-label="Close">&times;</button>
            <div className="promo-badge" aria-hidden="true"><span>{st.gb}GB</span><small>DATA</small></div>
            <p className="promo-kicker">Happy New Year from Tiv People</p>

            {step === 'offer' && (
              <>
                <h2 id="promo-h">Claim your {st.gb}GB data reward</h2>
                <p>Create a free account in the next 72 hours, add {needed} Tiv words, and we send your {st.gb}GB data.</p>
                {left && <p className="promo-clock" aria-live="off">Offer ends in <b>{left}</b></p>}
                <div className="promo-actions">
                  <Link to="/signup" className="btn primary big" onClick={() => setOpen(false)}>Sign up to claim</Link>
                  <Link to="/signin" className="btn" onClick={() => setOpen(false)}>I have an account</Link>
                </div>
                <p className="promo-fine">Only accounts created during the offer qualify.</p>
              </>
            )}

            {step === 'words' && (
              <>
                <h2 id="promo-h">Add {needed} Tiv words to claim</h2>
                <div className="promo-bar" role="progressbar" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={st.words} aria-label="Words added">
                  <i style={{ width: `${pct}%` }} />
                </div>
                <p className="promo-count"><b>{st.words}</b> of {needed} words added</p>
                <form className="stack" onSubmit={submit}>
                  <div className="field"><label htmlFor="pr-tiv">Tiv word or phrase</label>
                    <input id="pr-tiv" value={tiv} onChange={(e) => setTiv(e.target.value)} maxLength={60} required autoComplete="off" /></div>
                  <div className="field"><label htmlFor="pr-en">Meaning in English</label>
                    <input id="pr-en" value={english} onChange={(e) => setEnglish(e.target.value)} maxLength={120} required autoComplete="off" /></div>
                  <button className="btn primary big" disabled={busy}>{busy ? 'Adding...' : 'Add this word'}</button>
                </form>
                {msg.text && <p className={msg.bad ? 'err' : 'promo-ok'} role="status">{msg.text}</p>}
                <p className="promo-fine">Use real words you know, each different. We check every entry, and fake or copied words do not qualify.</p>
              </>
            )}

            {step === 'done' && (
              <>
                <h2 id="promo-h">Well done! Your {st.gb}GB is ready to claim</h2>
                <p>You added all {needed} words. Tap the button, send the message, and include the phone number for your data.</p>
                <div className="promo-actions">
                  <a className="btn promo-wa big" href={st.whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp to get your data</a>
                </div>
                <p className="promo-fine">Thank you for helping keep the Tiv language alive.</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
