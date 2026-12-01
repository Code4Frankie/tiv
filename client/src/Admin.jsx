import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from './api.js';

function Words({ api }) {
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ items: [], total: 0 });
  const [err, setErr] = useState('');
  const load = useCallback(() => api.entries(search).then(setData).catch((e) => setErr(e.message)), [api, search]);
  useEffect(() => { load(); }, [load]);
  const toggle = async (e) => { await api.verify(e._id, !e.verified); load(); };
  return (
    <section>
      <input placeholder="Search Tiv or English" value={search} onChange={(e) => setSearch(e.target.value)} />
      {err && <p className="err">{err}</p>}
      <p className="muted">{data.total} entries (showing up to 100)</p>
      <table>
        <thead><tr><th>Tiv</th><th>English</th><th>Source</th><th>Checked</th></tr></thead>
        <tbody>
          {data.items.map((e) => (
            <tr key={e._id}>
              <td>{e.tiv}</td><td>{e.english}</td><td>{e.source}</td>
              <td><input type="checkbox" checked={e.verified} onChange={() => toggle(e)} aria-label={`Checked by native speaker: ${e.tiv}`} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Import({ api }) {
  const [data, setData] = useState('');
  const [source, setSource] = useState('TLL Quizlet set');
  const [verified, setVerified] = useState(false);
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api.importWords({ data, source, verified });
      setMsg(`Added ${r.added}, skipped ${r.skipped} (duplicates or bad lines).`);
      setData('');
    } catch (err) { setMsg(err.message); }
  };
  return (
    <form className="stack" onSubmit={submit}>
      <label>Words, one per line: Tiv, then a tab or comma, then English
        <textarea rows={12} value={data} onChange={(e) => setData(e.target.value)} required />
      </label>
      <label>Source name <input value={source} onChange={(e) => setSource(e.target.value)} /></label>
      <label className="row"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> A native speaker has checked these</label>
      <button className="send">Add words</button>
      {msg && <p>{msg}</p>}
    </form>
  );
}

function ReviewItem({ item, api, onSaved }) {
  const [a, setA] = useState(item.correction || item.answer);
  const [saved, setSaved] = useState(false);
  return (
    <div className="card">
      <small>{new Date(item.createdAt).toLocaleString()} | {item.rating}</small>
      <p><b>Question:</b> {item.question}</p>
      <p><b>Answer given:</b> {item.answer}</p>
      {item.correction && <p><b>Suggested correction:</b> {item.correction}</p>}
      {saved ? <p>Saved as approved example.</p> : (
        <>
          <textarea rows={3} value={a} onChange={(e) => setA(e.target.value)} aria-label="Approved answer" />
          <button onClick={async () => { await api.addExample(item.question, a); setSaved(true); onSaved(); }}>Save as approved example</button>
        </>
      )}
    </div>
  );
}

function Reviews({ api }) {
  const [items, setItems] = useState([]);
  const [examples, setExamples] = useState([]);
  const load = useCallback(() => {
    api.feedback().then(setItems).catch(() => {});
    api.examples().then(setExamples).catch(() => {});
  }, [api]);
  useEffect(() => { load(); }, [load]);
  return (
    <section>
      <h2>Approved examples ({examples.length}; the latest 20 are used)</h2>
      {examples.map((x) => (
        <div className="card" key={x._id}>
          <p><b>Q:</b> {x.q}</p><p><b>A:</b> {x.a}</p>
          <button onClick={async () => { await api.deleteExample(x._id); load(); }}>Delete</button>
        </div>
      ))}
      <h2>User ratings ({items.length})</h2>
      {items.map((i) => <ReviewItem key={i._id} item={i} api={api} onSaved={load} />)}
    </section>
  );
}

export default function Admin() {
  const [key, setKey] = useState(sessionStorage.getItem('adminKey') || '');
  const [input, setInput] = useState('');
  const [tab, setTab] = useState('words');
  const api = useMemo(() => adminApi(key), [key]);

  if (!key) {
    return (
      <form className="stack admin" onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem('adminKey', input); setKey(input); }}>
        <label>Admin key <input type="password" value={input} onChange={(e) => setInput(e.target.value)} required /></label>
        <button className="send">Open admin</button>
      </form>
    );
  }
  return (
    <div className="admin">
      <nav>
        {['words', 'import', 'reviews'].map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
        <button onClick={() => { sessionStorage.removeItem('adminKey'); setKey(''); }}>Sign out</button>
        <a href="#">Back to chat</a>
      </nav>
      {tab === 'words' && <Words api={api} />}
      {tab === 'import' && <Import api={api} />}
      {tab === 'reviews' && <Reviews api={api} />}
    </div>
  );
}
