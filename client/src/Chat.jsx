import { useEffect, useRef, useState } from 'react';
import { chat, sendFeedback, startPayment, verifyPayment } from './api.js';
import { Link } from './router.jsx';
import { useAuth } from './auth.jsx';

const GREETING = 'I am Wasem, your Tiv learning assistant. Ask me anything in Tiv or English. I am still learning, so please tell me when a word is wrong.';
const naira = (n) => `\u20A6${Number(n).toLocaleString('en-NG')}`;
const dateOf = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Feedback({ question, answer }) {
  const [done, setDone] = useState(false);
  if (done) return <div className="fb">Thank you.</div>;
  const send = async (rating) => {
    const correction = rating === 'bad' ? window.prompt('How should it be written? (optional)') || '' : '';
    try { await sendFeedback({ rating, question, answer, correction }); } catch { /* ignore */ }
    setDone(true);
  };
  return (
    <div className="fb">
      Was this correct Tiv? <button onClick={() => send('good')}>Yes</button>
      <button onClick={() => send('bad')}>No</button>
    </div>
  );
}

function Subscribe({ reason, access }) {
  const { user } = useAuth();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const why = reason === 'out_of_scope'
    ? 'This question needs Wasem\u2019s AI helper, which is for subscribers.'
    : 'You have used your free AI answers.';
  const go = async () => {
    setBusy(true); setErr('');
    try { const { url } = await startPayment(); window.location.href = url; }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <div className="pay">
      <strong>{why}</strong>
      <span>{naira(access.priceNgn)} for {access.passDays} days of unlimited AI answers. The dictionary stays free.</span>
      {user ? (
        <div className="row">
          <button className="btn primary" onClick={go} disabled={busy || !access.payments}>{busy ? 'Opening payment...' : 'Subscribe'}</button>
        </div>
      ) : (
        <>
          <span>Create a free account to subscribe, so your pass works on any device.</span>
          <div className="row">
            <Link to="/signup" className="btn primary">Create account</Link>
            <Link to="/signin" className="btn">Sign in</Link>
          </div>
        </>
      )}
      {user && !access.payments && <span className="err">Payments are not open yet.</span>}
      {err && <span className="err">{err}</span>}
    </div>
  );
}

export default function Chat() {
  const { user, access, setAccess, ready } = useAuth();
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: GREETING, intro: true }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [msgs]);

  // Back from Paystack: /chat?reference=...
  useEffect(() => {
    if (!ready) return;
    const ref = new URLSearchParams(window.location.search).get('reference');
    if (!ref) return;
    (async () => {
      try {
        const r = await verifyPayment(ref);
        setAccess(r.access);
        setBanner(r.status === 'success' ? 'Payment received. Your pass is active.' : 'Payment is not complete yet. If you were charged, reload in a minute.');
      } catch (e) { setBanner(e.message); }
      window.history.replaceState({}, '', window.location.pathname);
    })();
  }, [ready, user, setAccess]);

  const submit = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    const history = msgs.filter((m) => !m.intro && !m.error).map(({ role, content }) => ({ role, content }));
    setText(''); setBusy(true);
    setMsgs((m) => [...m, { role: 'user', content: q }]);
    try {
      const r = await chat(q, history);
      if (r.access) setAccess(r.access);
      setMsgs((m) => [...m, { role: 'assistant', content: r.reply, question: q, mode: r.mode, paywall: r.paywall, notice: r.notice }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: 'assistant', content: err.message, error: true }]);
    } finally { setBusy(false); }
  };

  const statusLine = !access ? '' : access.subscribed
    ? `Subscriber until ${dateOf(access.expiresAt)}`
    : `Free AI answers left: ${access.freeLeft} of ${access.freeLimit}. Dictionary answers are always free.`;

  return (
    <section className="chat wrap narrow">
      <h1 className="page-title">Chat with Wasem</h1>
      {statusLine && <div className="status">{statusLine}</div>}
      {banner && <div className="status ok">{banner}</div>}
      <div className="log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'bot'} ${m.error ? 'err' : ''}`}>
            {m.mode === 'dictionary' && <span className="badge">Dictionary</span>}
            {m.mode === 'example' && <span className="badge">Approved answer</span>}
            {m.content}
            {m.notice === 'ai_down' && <div className="hint">The AI helper is resting right now, so this answer comes from the dictionary.</div>}
            {m.notice === 'busy' && <div className="hint">The free AI is busy today, so this answer comes from the dictionary. Try again tomorrow, or subscribe.</div>}
            {m.paywall && access && !access.subscribed && <Subscribe reason={m.paywall} access={access} />}
            {m.question && m.mode === 'ai' && <Feedback question={m.question} answer={m.content} />}
          </div>
        ))}
        {busy && <div className="msg bot">...</div>}
        <div ref={end} />
      </div>
      <p className="note">This assistant can make mistakes in Tiv. Do not rely on it for health, legal or money advice.</p>
      <form className="composer" onSubmit={submit}>
        <textarea
          rows={2} maxLength={1000} value={text} placeholder="Write a message" aria-label="Your message"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
        />
        <button className="btn primary" disabled={busy}>Send</button>
      </form>
    </section>
  );
}
