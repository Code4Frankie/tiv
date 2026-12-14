import { useCallback, useEffect, useRef, useState } from 'react';
import { words, posts, uploadMedia, mediaUrl } from './api.js';
import { Link } from './router.jsx';
import { useAuth } from './auth.jsx';
import { prepareFile, canRecord } from './media.js';

const ago = (d) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(d)) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

/* ---------- Word of the day ---------- */
export function WordOfDay() {
  const [w, setW] = useState(undefined);
  useEffect(() => { words.today().then((r) => setW(r.word)).catch(() => setW(null)); }, []);
  if (!w) return null;
  return (
    <div className="wod card" aria-label="Word of the day">
      <p className="eyebrow">Word of the day</p>
      <p className="wod-word">{w.tiv}</p>
      <p className="wod-mean">{w.english}</p>
      <p className="muted">A new word every day. {w.verified ? 'Checked by Tiv speakers.' : 'Still being checked by Tiv speakers.'}</p>
      <Link to="/chat" className="btn small">Ask the assistant about it</Link>
    </div>
  );
}

/* ---------- Add words, and help check words ---------- */
export function AddWords() {
  const { user } = useAuth();
  const [tiv, setTiv] = useState('');
  const [english, setEnglish] = useState('');
  const [msg, setMsg] = useState({ text: '', ok: true });
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState({ acceptAt: 3, items: [] });
  const [leaders, setLeaders] = useState([]);

  const load = useCallback(() => {
    words.pending().then(setPending).catch(() => {});
    words.leaders().then(setLeaders).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg({ text: '', ok: true });
    try {
      const r = await words.submit(tiv, english);
      setMsg({ text: r.message, ok: ['added', 'matched'].includes(r.status) });
      if (['added', 'matched', 'exists', 'already'].includes(r.status)) { setTiv(''); setEnglish(''); }
      load();
    } catch (ex) { setMsg({ text: ex.message, ok: false }); }
    setBusy(false);
  };

  const agree = async (id) => {
    try { await words.agree(id); } catch (ex) { setMsg({ text: ex.message, ok: false }); }
    load();
  };

  return (
    <section id="contribute" className="wrap">
      <h2>Teach the dictionary</h2>
      <p className="lead">
        Know a Tiv word that is missing? Add it, with its meaning. It joins the dictionary when {pending.acceptAt} different
        people suggest or agree with the same meaning, and suggestions with the fewest matches are dropped. You do not need
        to sign in or subscribe.
      </p>
      <div className="split top">
        <form className="card stack" onSubmit={submit}>
          <div className="field"><label htmlFor="w-tiv">Tiv word or phrase</label>
            <input id="w-tiv" value={tiv} onChange={(e) => setTiv(e.target.value)} maxLength={60} required autoComplete="off" /></div>
          <div className="field"><label htmlFor="w-en">Meaning in English</label>
            <input id="w-en" value={english} onChange={(e) => setEnglish(e.target.value)} maxLength={120} required autoComplete="off" /></div>
          <button className="btn primary" disabled={busy}>{busy ? 'Sending...' : 'Add this word'}</button>
          {msg.text && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}
          {!user && <p className="muted small-text">Tip: <Link to="/signup">create a free account</Link> so your name appears when your words are added.</p>}
        </form>
        <div className="card">
          <h3>Help check these words</h3>
          {pending.items.length === 0 && <p className="muted">Nothing waiting right now. Add a word to start one.</p>}
          <ul className="check-list">
            {pending.items.map((c) => (
              <li key={c.id}>
                <div><strong>{c.tiv}</strong> <span className="muted">= {c.english}</span><br />
                  <small className="muted">{c.count} {c.count === 1 ? 'person agrees' : 'people agree'}, needs {c.needs} more</small></div>
                <button className="btn small" onClick={() => agree(c.id)}>That is right</button>
              </li>
            ))}
          </ul>
          {leaders.length > 0 && (
            <>
              <h3 className="space-top">Top contributors</h3>
              <ol className="leaders">{leaders.map((l, i) => <li key={i}>{l.name}<span>{l.words} word{l.words === 1 ? '' : 's'} added</span></li>)}</ol>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Discussion ---------- */
function Attachments({ items }) {
  if (!items?.length) return null;
  return (
    <div className="attach">
      {items.map((m) => m.kind === 'image'
        ? <a key={m.id} href={mediaUrl(m.id)} target="_blank" rel="noopener noreferrer"><img src={mediaUrl(m.id)} alt="Photo shared in the discussion" loading="lazy" /></a>
        : <audio key={m.id} controls preload="none" src={mediaUrl(m.id)}>Your browser cannot play this audio.</audio>)}
    </div>
  );
}

function Recorder({ onDone, disabled }) {
  const [rec, setRec] = useState(null);
  const [secs, setSecs] = useState(0);
  const timer = useRef(null);
  const chunks = useRef([]);
  const stop = () => { clearInterval(timer.current); rec?.stop(); };
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        const blob = new Blob(chunks.current, { type: r.mimeType || 'audio/webm' });
        onDone(blob);
      };
      r.start();
      setRec(r); setSecs(0);
      timer.current = setInterval(() => setSecs((s) => { if (s >= 59) { r.stop(); clearInterval(timer.current); } return s + 1; }), 1000);
    } catch { onDone(null, 'The microphone could not be used. Check the browser permission.'); }
  };
  useEffect(() => () => clearInterval(timer.current), []);
  return rec
    ? <button type="button" className="btn small rec" onClick={stop}>Stop ({secs}s)</button>
    : <button type="button" className="btn small" onClick={start} disabled={disabled}>Record a voice note</button>;
}

function Composer({ onSubmit, withTitle, label, placeholder, rows = 3 }) {
  const { user } = useAuth();
  const [f, setF] = useState({ title: '', body: '', name: '' });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const add = async (file) => {
    setErr('');
    if (files.length >= 2) return setErr('You can add up to 2 files.');
    try {
      const blob = await prepareFile(file);
      setFiles((x) => [...x, { blob, url: URL.createObjectURL(blob), kind: blob.type.startsWith('audio/') ? 'audio' : 'image' }]);
    } catch (e) { setErr(e.message); }
  };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const mediaIds = [];
      for (const x of files) mediaIds.push((await uploadMedia(x.blob)).id);
      await onSubmit({ ...f, mediaIds });
      setF({ title: '', body: '', name: '' }); setFiles([]);
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };

  return (
    <form className="composer-box stack" onSubmit={submit}>
      {withTitle && (
        <div className="field"><label>Topic title</label>
          <input value={f.title} maxLength={120} required onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="For example: Your favourite Tiv proverb" /></div>
      )}
      <div className="field"><label>{label}</label>
        <textarea rows={rows} maxLength={2000} required value={f.body} placeholder={placeholder} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
      {!user && (
        <div className="field"><label>Your name (optional)</label>
          <input value={f.name} maxLength={30} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Visitor" /></div>
      )}
      {user ? (
        <div className="media-tools">
          <label className="btn small file">Add a photo or audio
            <input type="file" accept="image/*,audio/*" hidden onChange={(e) => { const x = e.target.files[0]; e.target.value = ''; if (x) add(x); }} />
          </label>
          {canRecord() && <Recorder disabled={files.length >= 2} onDone={(blob, error) => (blob ? add(new File([blob], 'voice', { type: blob.type })) : setErr(error))} />}
        </div>
      ) : (
        <p className="muted small-text"><Link to="/signin">Sign in</Link> or <Link to="/signup">create a free account</Link> to add photos and voice notes.</p>
      )}
      {files.length > 0 && (
        <div className="attach">
          {files.map((x, i) => (
            <span className="preview" key={i}>
              {x.kind === 'image' ? <img src={x.url} alt="Selected photo" /> : <audio controls src={x.url} />}
              <button type="button" className="btn small" onClick={() => setFiles((l) => l.filter((_, j) => j !== i))}>Remove</button>
            </span>
          ))}
        </div>
      )}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Posting...' : 'Post'}</button>
    </form>
  );
}

function PostView({ p, onChange, onRemoved, big }) {
  const { user } = useAuth();
  const [post, setPost] = useState(p);
  const [note, setNote] = useState('');
  useEffect(() => setPost(p), [p]);
  const like = async () => {
    try { const r = await posts.like(post.id); const next = { ...post, likedByMe: r.liked, likeCount: r.likeCount }; setPost(next); onChange?.(next); } catch { /* ignore */ }
  };
  const report = async () => {
    if (!window.confirm('Report this post to the moderators?')) return;
    try { await posts.report(post.id); setNote('Thank you. We will look at it.'); } catch (e) { setNote(e.message); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this post?')) return;
    try { await posts.remove(post.id); onRemoved?.(post); } catch (e) { setNote(e.message); }
  };
  return (
    <div className={big ? 'post big' : 'post'}>
      {post.title && <h3>{post.title}</h3>}
      <p className="post-meta">
        <strong>{post.authorName}</strong>
        {post.authorRole === 'admin' && <span className="badge">Team</span>}
        {post.authorRole === 'visitor' && post.authorName !== 'Visitor' && <span className="muted"> (visitor)</span>} &middot; {ago(post.createdAt)}
      </p>
      <p className="post-body">{post.body}</p>
      <Attachments items={post.media} />
      <div className="post-actions">
        <button onClick={like} aria-pressed={post.likedByMe}>{post.likedByMe ? '\u2665' : '\u2661'} {post.likeCount}</button>
        <button onClick={report}>Report</button>
        {(post.mine || user?.role === 'admin') && <button onClick={remove}>Delete</button>}
        {note && <span className="muted">{note}</span>}
      </div>
    </div>
  );
}

function Thread({ id, onCount }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => posts.get(id).then(setData).catch((e) => setErr(e.message)), [id]);
  useEffect(() => { load(); }, [load]);
  if (err) return <p className="err">{err}</p>;
  if (!data) return <p className="muted">Loading replies...</p>;
  const reply = async (b) => {
    const r = await posts.reply(id, b);
    setData((d) => ({ ...d, replies: [...d.replies, r] }));
    onCount?.(data.replies.length + 1);
  };
  return (
    <div className="thread">
      {data.replies.length === 0 && <p className="muted">No replies yet. Be the first.</p>}
      {data.replies.map((r) => (
        <PostView key={r.id} p={r} onRemoved={(x) => { setData((d) => ({ ...d, replies: d.replies.filter((y) => y.id !== x.id) })); onCount?.(data.replies.length - 1); }} />
      ))}
      <Composer onSubmit={reply} label="Your reply" placeholder="Write a reply" rows={2} />
    </div>
  );
}

export function Discussion() {
  const [items, setItems] = useState([]);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async (before) => {
    try {
      const r = await posts.list(before);
      setItems((x) => (before ? [...x, ...r.items] : r.items));
      setMore(r.more);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async (b) => {
    const t = await posts.create(b);
    setItems((x) => [t, ...x]);
    setOpen(t.id);
  };

  return (
    <section id="community" className="wrap">
      <div className="disc-head">
        <div>
          <h2>Community discussion</h2>
          <p className="lead">Share a proverb, ask how to say something, tell a story, or help someone learn. Everyone is welcome.</p>
        </div>
        <WordOfDay />
      </div>
      <div className="card">
        <h3>Start a topic</h3>
        <Composer onSubmit={create} withTitle label="Your message" placeholder="Write in Tiv or English" />
      </div>
      <div className="topics">
        {loading && <p className="muted">Loading...</p>}
        {err && <p className="err">{err}</p>}
        {!loading && !err && items.length === 0 && <p className="muted">No topics yet. Start the first one.</p>}
        {items.map((t) => (
          <article className="card topic" key={t.id}>
            <PostView p={t} big onChange={(n) => setItems((x) => x.map((y) => (y.id === n.id ? n : y)))} onRemoved={(r) => setItems((x) => x.filter((y) => y.id !== r.id))} />
            <button className="btn small" onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id}>
              {open === t.id ? 'Hide replies' : `Replies (${t.replyCount})`}
            </button>
            {open === t.id && <Thread id={t.id} onCount={(n) => setItems((x) => x.map((y) => (y.id === t.id ? { ...y, replyCount: n } : y)))} />}
          </article>
        ))}
        {more && <button className="btn" onClick={() => load(items[items.length - 1].lastActivityAt)}>Show older topics</button>}
      </div>
    </section>
  );
}
