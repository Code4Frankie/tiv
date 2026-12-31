import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from './api.js';
import { useAuth, PasswordInput } from './auth.jsx';

function Status({ api }) {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.status().then(setS).catch((e) => setErr(e.message)); }, [api]);
  if (err) return <p className="err">{err}</p>;
  if (!s) return <p>Loading...</p>;
  const ai = s.ai.ok ? 'working' : s.ai.reason === 'no_credit' ? 'NOT WORKING: the Anthropic account has no credit (dictionary mode is on)' : 'NOT WORKING: last request failed (dictionary mode is on)';
  return (
    <section className="card">
      <p><b>WASEM&rsquo;s AI:</b> {ai}{s.ai.at ? ` (last checked ${new Date(s.ai.at).toLocaleString()})` : ' (no request yet)'}</p>
      <p><b>WASEM answers given today to visitors and members:</b> {s.aiToday} of {s.settings.freeDaily}</p>
      <p><b>Active subscribers:</b> {s.activeSubscribers} &nbsp; <b>Paid payments:</b> {s.paidPayments} &nbsp; <b>Visitors:</b> {s.visitors} &nbsp; <b>Accounts:</b> {s.users}</p>
      <p><b>Words waiting for matches:</b> {s.pendingWords} &nbsp; <b>Discussion topics:</b> {s.topics} &nbsp; <b>Family trees:</b> {s.familyTrees ?? 0} &nbsp; <b>People in trees:</b> {s.familyPeople ?? 0}</p>
      <p><b>Visitors (no account):</b> {s.settings.visitor.messages} messages, {s.settings.visitor.ai} WASEM answers and {s.settings.visitor.dict} dictionary matches a day</p>
      <p><b>Members (free account):</b> {s.settings.member.messages} messages, {s.settings.member.ai} WASEM answers and {s.settings.member.dict} dictionary matches a day</p>
      <p><b>Subscriptions:</b> {s.subscriptionsEnabled ? `ON (\u20A6${s.settings.priceNgn} for ${s.settings.passDays} days)` : 'OFF for now (the code is kept; set SUBSCRIPTIONS_ENABLED=1 on Render to switch it on)'}</p>
      <p><b>Email:</b> {s.email === 'off' ? 'NOT SET UP: new accounts are not being verified and password reset emails cannot be sent (add BREVO_API_KEY or RESEND_API_KEY on Render)' : s.email === 'console' ? 'development mode (emails are printed in the server console)' : `sending through ${s.email}`}</p>
      <p><b>Payments:</b> {s.paymentsReady ? 'connected' : 'not set up (add PAYSTACK_SECRET_KEY on Render)'}</p>
    </section>
  );
}

function Reward({ api }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.promo().then(setD).catch((e) => setErr(e.message)); }, [api]);
  if (err) return <p className="err">{err}</p>;
  if (!d) return <p>Loading...</p>;
  const fmt = (t) => new Date(t).toLocaleString();
  return (
    <section>
      <p><b>New Year reward:</b> {d.gb}GB data after {d.needed} words. Offer runs {fmt(d.start)} to {fmt(d.end)}.</p>
      <p><b>Signed up in the offer:</b> {d.signedUp} &nbsp; <b>Finished the words:</b> {d.finished.length}</p>
      <p className="muted">Check their words in the Community tab, then send the data when they message you on WhatsApp. They give you the name and email shown here.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Finished</th></tr></thead>
          <tbody>{d.finished.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{fmt(u.promoDoneAt)}</td></tr>)}</tbody>
        </table>
      </div>
      {d.finished.length === 0 && <p className="muted">Nobody has finished yet.</p>}
    </section>
  );
}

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

function AddExample({ api, onSaved }) {
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await api.addExample(q, a); setQ(''); setA(''); setMsg('Saved.'); onSaved(); } catch (err) { setMsg(err.message); }
  };
  return (
    <form className="stack card" onSubmit={submit}>
      <strong>Add an approved question and answer (natural Tiv)</strong>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question" required />
      <textarea rows={3} value={a} onChange={(e) => setA(e.target.value)} placeholder="Answer" required />
      <button className="send">Save example</button>
      {msg && <span>{msg}</span>}
    </form>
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
      <AddExample api={api} onSaved={load} />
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

function Community({ api }) {
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.contributions(status).then(setItems).catch((e) => setErr(e.message)), [api, status]);
  useEffect(() => { load(); }, [load]);
  const act = async (fn, id) => { try { await fn(id); load(); } catch (e) { setErr(e.message); } };
  return (
    <section>
      <div className="tabs">
        {['pending', 'accepted', 'rejected', 'expired'].map((t) => <button key={t} className={status === t ? 'on' : ''} onClick={() => setStatus(t)}>{t}</button>)}
      </div>
      {err && <p className="err">{err}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Tiv</th><th>Meaning</th><th>Matches</th><th>Contributors</th><th>{status === 'pending' ? 'Action' : 'Note'}</th></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c._id}>
                <td>{c.tiv}</td><td>{c.english}</td><td>{c.count}</td>
                <td>{(c.contributors || []).map((x) => x.name).join(', ')}</td>
                <td>{status === 'pending'
                  ? <><button className="btn small" onClick={() => act(api.acceptContribution, c._id)}>Accept</button> <button className="btn small" onClick={() => act(api.rejectContribution, c._id)}>Reject</button></>
                  : c.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {items.length === 0 && <p className="muted">Nothing here.</p>}
    </section>
  );
}

function Moderation({ api }) {
  const [filter, setFilter] = useState('reported');
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.posts(filter).then(setItems).catch((e) => setErr(e.message)), [api, filter]);
  useEffect(() => { load(); }, [load]);
  const set = async (id, status) => { try { await api.setPostStatus(id, status); load(); } catch (e) { setErr(e.message); } };
  return (
    <section>
      <div className="tabs">
        <button className={filter === 'reported' ? 'on' : ''} onClick={() => setFilter('reported')}>reported or hidden</button>
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>latest</button>
      </div>
      {err && <p className="err">{err}</p>}
      {items.map((p) => (
        <div className="card" key={p.id}>
          <small>{p.kind} by {p.authorName} &middot; {new Date(p.createdAt).toLocaleString()} &middot; {p.status} &middot; {p.reports} report(s) &middot; {p.media} file(s)</small>
          {p.title && <p><b>{p.title}</b></p>}
          <p>{p.body}</p>
          <button className="btn small" onClick={() => set(p.id, 'visible')}>Show</button>{' '}
          <button className="btn small" onClick={() => set(p.id, 'hidden')}>Hide</button>{' '}
          <button className="btn small" onClick={() => set(p.id, 'deleted')}>Delete</button>
        </div>
      ))}
      {items.length === 0 && <p className="muted">Nothing to review.</p>}
    </section>
  );
}

function Users({ api }) {
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.users().then(setUsers).catch((e) => setErr(e.message)), [api]);
  useEffect(() => { load(); }, [load]);
  return (
    <section>
      {err && <p className="err">{err}</p>}
      <p className="muted">{users.length} accounts (latest 200)</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Pass until</th><th>Joined</th><th>Disabled</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
                <td>{u.subscribedUntil ? new Date(u.subscribedUntil).toLocaleDateString() : '-'}</td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td><input type="checkbox" checked={!!u.disabled} onChange={async () => { try { await api.setDisabled(u._id, !u.disabled); load(); } catch (e) { setErr(e.message); } }} aria-label={`Disable ${u.email}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AdminGate() {
  const { user, signIn, signUpAdmin, signOut } = useAuth();
  const [mode, setMode] = useState('signin');
  const [f, setF] = useState({ name: '', email: '', password: '', again: '', code: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (mode === 'signup' && f.password !== f.again) return setErr('The two passwords do not match.');
    setBusy(true);
    try {
      if (mode === 'signin') await signIn({ email: f.email, password: f.password });
      else await signUpAdmin({ name: f.name, email: f.email, password: f.password, code: f.code });
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  return (
    <section className="wrap narrow">
      <h1 className="page-title">Admin</h1>
      {user && <p className="err" role="alert">You are signed in as {user.email}, which is not an admin account. <button className="btn small" onClick={signOut}>Sign out</button></p>}
      <div className="tabs">
        <button className={mode === 'signin' ? 'on' : ''} onClick={() => setMode('signin')}>Admin sign in</button>
        <button className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Create admin account</button>
      </div>
      <form className="card form-card stack" onSubmit={submit}>
        {mode === 'signup' && (
          <div className="field"><label htmlFor="ad-name">Your name</label>
            <input id="ad-name" required minLength={2} maxLength={80} value={f.name} onChange={set('name')} autoComplete="name" /></div>
        )}
        <div className="field"><label htmlFor="ad-email">Email</label>
          <input id="ad-email" type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></div>
        <PasswordInput id="ad-pw" label="Password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} hint={mode === 'signup' ? 'At least 8 characters.' : ''} value={f.password} onChange={set('password')} />
        {mode === 'signup' && (
          <>
            <PasswordInput id="ad-pw2" label="Type the password again" autoComplete="new-password" value={f.again} onChange={set('again')} />
            <PasswordInput id="ad-code" label="Admin sign-up code" autoComplete="off" hint="The secret code set on the server (ADMIN_SIGNUP_CODE)." value={f.code} onChange={set('code')} />
          </>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create admin account'}</button>
      </form>
    </section>
  );
}

export default function Admin() {
  const { user, ready } = useAuth();
  const [tab, setTab] = useState('status');
  const api = useMemo(() => adminApi(), []);
  if (!ready) return <section className="wrap"><p>Loading...</p></section>;
  if (!user || user.role !== 'admin') return <AdminGate />;
  return (
    <section className="wrap admin">
      <h1 className="page-title">Admin</h1>
      <nav className="tabs" aria-label="Admin sections">
        {['status', 'reward', 'words', 'community', 'posts', 'import', 'reviews', 'users'].map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
      {tab === 'status' && <Status api={api} />}
      {tab === 'reward' && <Reward api={api} />}
      {tab === 'words' && <Words api={api} />}
      {tab === 'community' && <Community api={api} />}
      {tab === 'posts' && <Moderation api={api} />}
      {tab === 'import' && <Import api={api} />}
      {tab === 'reviews' && <Reviews api={api} />}
      {tab === 'users' && <Users api={api} />}
    </section>
  );
}
