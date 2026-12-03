import { useState } from 'react';
import { Link, navigate } from './router.jsx';
import { useAuth, PasswordInput } from './auth.jsx';

function Shell({ title, children, footer }) {
  return (
    <section className="wrap narrow">
      <h1 className="page-title">{title}</h1>
      <div className="card form-card">{children}</div>
      <p className="muted center">{footer}</p>
    </section>
  );
}

export function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const u = await signIn({ email, password }); navigate(u.role === 'admin' ? '/admin' : '/chat'); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <Shell title="Sign in" footer={<>New here? <Link to="/signup">Create a free account</Link></>}>
      <form onSubmit={submit} className="stack">
        <div className="field">
          <label htmlFor="si-email">Email</label>
          <input id="si-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <PasswordInput id="si-pw" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </Shell>
  );
}

export function SignUp() {
  const { signUp } = useAuth();
  const [f, setF] = useState({ name: '', email: '', password: '', again: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.password !== f.again) return setErr('The two passwords do not match.');
    setBusy(true);
    try { await signUp({ name: f.name, email: f.email, password: f.password }); navigate('/chat'); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <Shell title="Create your free account" footer={<>Already have an account? <Link to="/signin">Sign in</Link></>}>
      <form onSubmit={submit} className="stack">
        <div className="field">
          <label htmlFor="su-name">Your name</label>
          <input id="su-name" autoComplete="name" required minLength={2} maxLength={80} value={f.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="su-email">Email</label>
          <input id="su-email" type="email" autoComplete="email" required value={f.email} onChange={set('email')} />
        </div>
        <PasswordInput id="su-pw" label="Password" autoComplete="new-password" hint="At least 8 characters." value={f.password} onChange={set('password')} />
        <PasswordInput id="su-pw2" label="Type the password again" autoComplete="new-password" value={f.again} onChange={set('again')} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
    </Shell>
  );
}
