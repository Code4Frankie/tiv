import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, navigate } from './router.jsx';
import { useAuth } from './auth.jsx';
import { families } from './api.js';
import ReadMore from './ReadMore.jsx';
import { buildIndex, branchSize, generations, pathTo, search, lifeSpan } from './familyUtil.js';

/* ---------- Find a family ---------- */
export function FamilyList() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    const t = setTimeout(() => families.list(q.trim()).then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [q, user?.id]);
  const mine = (data?.trees || []).filter((t) => t.status === 'member');
  const others = (data?.trees || []).filter((t) => t.status !== 'member');
  return (
    <section className="wrap" aria-labelledby="fam-h">
      <p className="eyebrow">Family trees</p>
      <h1 id="fam-h">Trace your roots</h1>
      <ReadMore lead text="Every Tiv family can keep its own private tree. Only members of the family can see the names inside it. Find your family by name or place, ask to join, and the keeper of the tree will welcome you. Wherever you live, you can find your people." />
      {err && <p className="err" role="alert">{err}</p>}

      {mine.length > 0 && (
        <>
          <h2 className="space-top">Your family trees</h2>
          <div className="cards3">
            {mine.map((t) => <TreeCard key={t.id} t={t} />)}
          </div>
        </>
      )}

      <h2 className="space-top">Find your family</h2>
      <div className="tree-tools">
        <label className="visually-hidden" htmlFor="fam-q">Search by family name or place</label>
        <input id="fam-q" type="search" placeholder="Family name or place, for example Muemue or Vandeikya" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!data && !err && <p>Loading...</p>}
      {data && others.length === 0 && <p className="muted">{q ? 'No family found with that name or place. You can start the tree for your family below.' : 'No other family trees yet.'}</p>}
      <div className="cards3">
        {others.map((t) => <TreeCard key={t.id} t={t} />)}
      </div>

      <div className="space-top">
        {user ? <StartTree /> : <p className="card">To find your family, ask to join or start a tree, <Link to="/signin">sign in</Link> or <Link to="/signup">create a free account</Link>.</p>}
      </div>
    </section>
  );
}

function TreeCard({ t }) {
  return (
    <article className="card tree-card">
      <h3>{t.name}</h3>
      {t.place && <p className="muted small-text">{t.place}</p>}
      {t.founder && <p className="small-text">Founder: <strong>{t.founder}</strong></p>}
      {t.status === 'member'
        ? <Link to={`/family/${t.slug}`} className="btn primary small">Open the tree</Link>
        : <Link to={`/family/${t.slug}`} className="btn small">{t.status === 'pending' ? 'Request sent' : 'Ask to join'}</Link>}
    </article>
  );
}

function StartTree() {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', founderName: '', place: '', about: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await families.create(f); navigate(`/family/${r.slug}`); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Start a family tree</button>;
  return (
    <form className="card stack start-tree" onSubmit={submit}>
      <h3>Start a family tree</h3>
      <div className="field"><label htmlFor="ft-name">Family name</label><input id="ft-name" value={f.name} onChange={set('name')} maxLength={80} required placeholder="For example: Ahile family" /></div>
      <div className="field"><label htmlFor="ft-founder">Founder&rsquo;s name</label><input id="ft-founder" value={f.founderName} onChange={set('founderName')} maxLength={80} required placeholder="The oldest ancestor you know" /></div>
      <div className="field"><label htmlFor="ft-place">Place (optional)</label><input id="ft-place" value={f.place} onChange={set('place')} maxLength={120} /></div>
      <div className="field"><label htmlFor="ft-about">About the family (optional)</label><textarea id="ft-about" rows={3} value={f.about} onChange={set('about')} maxLength={600} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row wrap-row">
        <button className="btn primary" disabled={busy}>{busy ? 'Creating...' : 'Create the tree'}</button>
        <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

/* ---------- One tree ---------- */
export function FamilyTree({ slug }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState(null); // 'child' | 'wife' | 'edit' | null
  const [closed, setClosed] = useState(() => new Set());
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState('');

  const load = useCallback(() => families.get(slug).then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), [slug]);
  useEffect(() => { load(); }, [load, user?.id]);

  const people = data?.people;
  const ix = useMemo(() => (people ? buildIndex(people) : null), [people]);
  const hits = useMemo(() => (people ? search(people, q) : []), [people, q]);
  const hitIds = useMemo(() => new Set(hits.map((h) => h.id)), [hits]);

  // Branches on the way to a search result are opened.
  const forcedOpen = useMemo(() => {
    const s = new Set();
    if (ix) for (const h of hits) pathTo(ix, h.id).forEach((id) => s.add(id));
    return s;
  }, [ix, hits]);

  if (err) return <section className="wrap"><p className="err" role="alert">{err}</p><p><Link to="/family">&larr; All family trees</Link></p></section>;
  if (!data) return <section className="wrap"><p>Loading...</p></section>;

  if (data.locked) return <LockedTree slug={slug} data={data} reload={load} />;
  const { tree } = data;
  const person = sel ? ix.byId.get(sel) : null;
  const root = ix.byId.get(tree.rootId);
  const toggle = (id) => setClosed((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allIds = people.filter((p) => p.relation === 'blood').map((p) => p.id);
  const done = async (msg) => { setMode(null); setFlash(msg || ''); await load(); };
  const choose = (id) => { setSel(id); setMode(null); setFlash(''); };

  const remove = async () => {
    if (!person) return;
    const many = person.relation === 'blood' && branchSize(ix, person.id) > 0;
    const ask = many ? `Remove ${person.fullName}, his wives and all his descendants (${branchSize(ix, person.id)} people)? This cannot be undone.` : `Remove ${person.fullName}? This cannot be undone.`;
    if (!window.confirm(ask)) return;
    try { await families.remove(slug, person.id); setSel(null); setFlash('Removed.'); await load(); } catch (e) { setFlash(e.message); }
  };

  const renderNode = (p, depth) => {
    const kids = ix.kids.get(p.id) || [];
    const wives = ix.wives.get(p.id) || [];
    const isClosed = (closed.has(p.id) || false) && !forcedOpen.has(p.id);
    return (
      <li className="node" key={p.id}>
        <div className={`person ${p.gender}${sel === p.id ? ' sel' : ''}${hitIds.has(p.id) ? ' hit' : ''}`}>
          {kids.length ? (
            <button type="button" className="tog" onClick={() => toggle(p.id)} aria-expanded={!isClosed} aria-label={`${isClosed ? 'Open' : 'Close'} the branch of ${p.fullName}`}>{isClosed ? '+' : '\u2212'}</button>
          ) : <span className="tog none" aria-hidden="true">&middot;</span>}
          <button type="button" className="pname" onClick={() => choose(p.id)} aria-pressed={sel === p.id}>{p.fullName}</button>
          {lifeSpan(p) && <span className="life">{lifeSpan(p)}</span>}
          {kids.length > 0 && <span className="count">{branchSize(ix, p.id)} descendant{branchSize(ix, p.id) === 1 ? '' : 's'}</span>}
        </div>
        {wives.length > 0 && (
          <div className="wives">
            {wives.map((w) => (
              <button type="button" key={w.id} className={`wife${sel === w.id ? ' sel' : ''}${hitIds.has(w.id) ? ' hit' : ''}`} onClick={() => choose(w.id)}>
                <span className="wl">Wife</span>{w.fullName}
              </button>
            ))}
          </div>
        )}
        {kids.length > 0 && !isClosed && <ul>{kids.map((c) => renderNode(c, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <section className="wrap" aria-labelledby="tree-h">
      <p><Link to="/family">&larr; All family trees</Link></p>
      <h1 id="tree-h">{tree.name}</h1>
      <p className="muted small-text">Private: only members of this family can see this tree.</p>
      {tree.place && <p className="muted">{tree.place}</p>}
      {tree.about && <ReadMore text={tree.about} />}
      <p className="muted small-text">{people.length} people &middot; {generations(ix, tree.rootId)} generations{tree.ownerName ? ` \u00b7 kept by ${tree.ownerName}` : ''}</p>
      {data.canManage && <KeeperPanel slug={slug} data={data} reload={load} />}

      <div className="tree-tools">
        <label className="visually-hidden" htmlFor="tree-q">Search this tree</label>
        <input id="tree-q" type="search" placeholder="Search for a name" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn small" onClick={() => setClosed(new Set())}>Open all</button>
        <button type="button" className="btn small" onClick={() => setClosed(new Set(allIds.filter((id) => id !== tree.rootId)))}>Close branches</button>
        {q.trim().length >= 2 && <span className="muted small-text" role="status">{hits.length} found</span>}
      </div>

      <div className="tree-layout">
        <div className="tree-box">
          <ul className="tree">{root && renderNode(root, 0)}</ul>
        </div>
        <aside className="card person-panel" aria-live="polite">
          {!person ? (
            <p className="muted">Tap a name to see details and add family members.</p>
          ) : (
            <>
              <h2>{person.fullName}</h2>
              <dl className="facts">
                <dt>Role</dt><dd>{person.relation === 'spouse' ? `Wife of ${ix.byId.get(person.spouseOf)?.fullName || ''}` : person.gender === 'male' ? 'Son / father' : 'Daughter'}</dd>
                {person.fatherId && <><dt>Father</dt><dd><button className="linkish" onClick={() => choose(person.fatherId)}>{ix.byId.get(person.fatherId)?.fullName}</button></dd></>}
                {person.motherId && <><dt>Mother</dt><dd><button className="linkish" onClick={() => choose(person.motherId)}>{ix.byId.get(person.motherId)?.fullName}</button></dd></>}
                {lifeSpan(person) && <><dt>Years</dt><dd>{lifeSpan(person)}{person.deceased ? ' (late)' : ''}</dd></>}
                {person.addedByName && <><dt>Added by</dt><dd>{person.addedByName}</dd></>}
              </dl>
                            {person.bio && <ReadMore text={person.bio} />}
              {flash && <p className="ok small-text" role="status">{flash}</p>}
              {!mode && (
                <div className="row wrap-row">
                  {person.relation === 'blood' && person.gender === 'male' && <button className="btn small primary" onClick={() => setMode('child')}>Add child</button>}
                  {person.relation === 'blood' && person.gender === 'male' && <button className="btn small" onClick={() => setMode('wife')}>Add wife</button>}
                  {person.canEdit && <button className="btn small" onClick={() => setMode('edit')}>Edit</button>}
                  {data.canManage && person.id !== tree.rootId && <button className="btn small danger" onClick={remove}>Remove</button>}
                </div>
              )}
              {mode && <PersonForm key={`${mode}-${person.id}`} slug={slug} mode={mode} person={person} wives={ix.wives.get(person.id) || []} onDone={done} onCancel={() => setMode(null)} />}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function PersonForm({ slug, mode, person, wives, onDone, onCancel }) {
  const editing = mode === 'edit';
  const [f, setF] = useState(() => editing
    ? { fullName: person.fullName, gender: person.gender, birthYear: person.birthYear ?? '', deathYear: person.deathYear ?? '', deceased: person.deceased, bio: person.bio || '', motherId: '' }
    : { fullName: '', gender: mode === 'wife' ? 'female' : 'male', birthYear: '', deathYear: '', deceased: false, bio: '', motherId: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (editing) { await families.edit(slug, person.id, f); await onDone('Saved.'); }
      else { await families.add(slug, { ...f, type: mode, parentId: person.id }); await onDone(mode === 'wife' ? 'Wife added.' : 'Child added.'); }
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };
  const title = editing ? `Edit ${person.fullName}` : mode === 'wife' ? `Add a wife of ${person.fullName}` : `Add a child of ${person.fullName}`;
  const canPickGender = mode === 'child';
  return (
    <form className="stack person-form" onSubmit={submit}>
      <h4>{title}</h4>
      <div className="field"><label htmlFor="pf-name">Full name</label><input id="pf-name" value={f.fullName} onChange={set('fullName')} maxLength={80} required autoComplete="off" /></div>
      {canPickGender && (
        <fieldset className="radios"><legend>Son or daughter</legend>
          <label><input type="radio" name="pf-g" checked={f.gender === 'male'} onChange={() => setF((x) => ({ ...x, gender: 'male' }))} /> Son</label>
          <label><input type="radio" name="pf-g" checked={f.gender === 'female'} onChange={() => setF((x) => ({ ...x, gender: 'female' }))} /> Daughter</label>
        </fieldset>
      )}
      {mode === 'child' && wives.length > 0 && (
        <div className="field"><label htmlFor="pf-mum">Mother (optional)</label>
          <select id="pf-mum" value={f.motherId} onChange={set('motherId')}><option value="">Not known</option>{wives.map((w) => <option key={w.id} value={w.id}>{w.fullName}</option>)}</select></div>
      )}
      <div className="row wrap-row">
        <div className="field"><label htmlFor="pf-by">Born (year)</label><input id="pf-by" inputMode="numeric" value={f.birthYear} onChange={set('birthYear')} maxLength={4} /></div>
        <div className="field"><label htmlFor="pf-dy">Died (year)</label><input id="pf-dy" inputMode="numeric" value={f.deathYear} onChange={set('deathYear')} maxLength={4} /></div>
      </div>
      <label className="check"><input type="checkbox" checked={f.deceased || f.deathYear !== ''} disabled={f.deathYear !== ''} onChange={set('deceased')} /> No longer living</label>
      <div className="field"><label htmlFor="pf-bio">Note (optional)</label><textarea id="pf-bio" rows={3} value={f.bio} onChange={set('bio')} maxLength={600} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row wrap-row">
        <button className="btn primary small" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        <button type="button" className="btn small" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/* ---------- A tree you are not (yet) a member of ---------- */
function LockedTree({ slug, data, reload }) {
  const { tree } = data;
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await families.join(slug, note); await reload(); } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  return (
    <section className="wrap" aria-labelledby="lock-h">
      <p><Link to="/family">&larr; All family trees</Link></p>
      <h1 id="lock-h">{tree.name}</h1>
      {tree.place && <p className="muted">{tree.place}</p>}
      {tree.founder && <p>Founder: <strong>{tree.founder}</strong></p>}
      <div className="card stack locked">
        <h2>This family tree is private</h2>
        <p>Only members of the family can see the people in it.</p>
        {!data.signedIn && <p><Link to="/signin" className="btn primary">Sign in</Link> or <Link to="/signup">create a free account</Link> to ask to join.</p>}
        {data.signedIn && data.status === 'pending' && <p role="status"><strong>Your request has been sent.</strong> The keeper of this tree will answer it. Come back later.</p>}
        {data.signedIn && !data.status && (
          <form className="stack" onSubmit={send}>
            <div className="field"><label htmlFor="jn">Tell the family who you are (optional)</label>
              <textarea id="jn" rows={3} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: I am the grandson of Terkimbi, living in London." /></div>
            {err && <p className="err" role="alert">{err}</p>}
            <div><button className="btn primary" disabled={busy}>{busy ? 'Sending...' : 'Ask to join this family'}</button></div>
          </form>
        )}
      </div>
    </section>
  );
}

/* ---------- The keeper approves members ---------- */
function KeeperPanel({ slug, data, reload }) {
  const [err, setErr] = useState('');
  const [open, setOpen] = useState((data.requests || []).length > 0);
  const act = async (fn) => { setErr(''); try { await fn(); await reload(); } catch (e) { setErr(e.message); } };
  const reqs = data.requests || [];
  const members = data.members || [];
  return (
    <details className="card keeper" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><strong>Keeper&rsquo;s panel</strong>{reqs.length > 0 ? ` \u00b7 ${reqs.length} waiting` : ''}</summary>
      {err && <p className="err" role="alert">{err}</p>}
      <h3>Requests to join</h3>
      {reqs.length === 0 && <p className="muted small-text">No requests waiting.</p>}
      <ul className="plain">
        {reqs.map((r) => (
          <li key={r.userId}>
            <span><strong>{r.name}</strong>{r.note ? ` \u2014 ${r.note}` : ''}</span>
            <span className="row wrap-row">
              <button className="btn small primary" onClick={() => act(() => families.approve(slug, r.userId))}>Approve</button>
              <button className="btn small" onClick={() => act(() => families.decline(slug, r.userId))}>Decline</button>
            </span>
          </li>
        ))}
      </ul>
      <h3>Members ({members.length})</h3>
      {members.length === 0 && <p className="muted small-text">Only you so far.</p>}
      <ul className="plain">
        {members.map((m) => (
          <li key={m.userId}><span>{m.name}</span>
            <button className="btn small danger" onClick={() => window.confirm(`Remove ${m.name} from this family?`) && act(() => families.removeMember(slug, m.userId))}>Remove</button></li>
        ))}
      </ul>
    </details>
  );
}
