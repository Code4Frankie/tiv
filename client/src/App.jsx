import { useEffect, useRef, useState } from 'react';
import { chat, sendFeedback } from './api.js';
import Admin from './Admin.jsx';

const GREETING = 'Ask me anything in Tiv or English. I am still learning, so please tell me when a word is wrong.';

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

function Chat() {
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: GREETING, intro: true }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const submit = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    const history = msgs.filter((m) => !m.intro && !m.error).map(({ role, content }) => ({ role, content }));
    setText('');
    setBusy(true);
    setMsgs((m) => [...m, { role: 'user', content: q }]);
    try {
      const { reply } = await chat(q, history);
      setMsgs((m) => [...m, { role: 'assistant', content: reply, question: q }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: 'assistant', content: err.message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <main aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'bot'} ${m.error ? 'err' : ''}`}>
            {m.content}
            {m.question && <Feedback question={m.question} answer={m.content} />}
          </div>
        ))}
        {busy && <div className="msg bot">...</div>}
        <div ref={end} />
      </main>
      <p className="note">This assistant can make mistakes in Tiv. Do not rely on it for health, legal or money advice.</p>
      <form onSubmit={submit}>
        <textarea
          rows={2} maxLength={1000} value={text} placeholder="Write a message"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
        />
        <button className="send" disabled={busy}>Send</button>
      </form>
    </>
  );
}

export default function App() {
  const [admin, setAdmin] = useState(window.location.hash === '#admin');
  useEffect(() => {
    const f = () => setAdmin(window.location.hash === '#admin');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return (
    <div className="app">
      <header>
        <div>
          <h1>Tiv Assistant - Wasem</h1>
          <p>{admin ? 'Admin: words, reviews and approved examples' : 'Ask in Tiv or English. Answers come in Tiv.'}</p>
        </div>
      </header>
      {admin ? <Admin /> : <Chat />}
    </div>
  );
}
