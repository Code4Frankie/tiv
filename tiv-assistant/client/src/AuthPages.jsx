import { useEffect, useRef, useState } from 'react';
import { Link, navigate } from './router.jsx';
import { useAuth, PasswordInput } from './auth.jsx';
import { auth } from './api.js';

function Shell({ title, children, footer }) {
  return (
    <section className="wrap narrow">
      <h1 className="page-title">{title}</h1>
      <div className="card form-card">{children}</div>
      {footer && <p className="muted center">{footer}</p>}
    </section>
  );
}

// "Send it again" button with a 60 second wait, so people cannot flood the inbox.
function ResendButton({ email, label = 'Send the email again' }) {
  const [wait, setWait] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  const send = async () => {
    setWait(60); setMsg('');
    try { const r = await auth.resendVerification(email); setMsg(r.message); }
    catch (e) { setMsg(e.message); }
  };
  return (
    <div className="stack">
      <button type="button" className="btn" onClick={send} disabled={wait > 0}>{wait > 0 ? `${label} (${wait}s)` : label}</button>
      {msg && <p className="ok" role="status">{msg}</p>}
    </div>
  );
}

function CheckEmail({ email, emailSent }) {
  return (
    <Shell title="Check your email" footer={<>Wrong address? <Link to="/signup">Start again</Link></>}>
      <div className="stack">
        {emailSent
          ? <p>We sent a confirmation link to <strong>{email}</strong>. Open it to finish creating your account. The link works for 24 hours.</p>
          : <p className="err" role="alert">Your account was created, but we could not send the email just now. Use the button below to try again.</p>}
        <p className="muted">Nothing in your inbox? Look in the spam folder too.</p>
        <ResendButton email={email} />
      </div>
    </Shell>
  );
}

export function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setUnverified(false);
    try { const u = await signIn({ email, password }); navigate(u.role === 'admin' ? '/admin' : '/chat'); }
    catch (ex) { setErr(ex.message); setUnverified(ex.code === 'unverified'); setBusy(false); }
  };
  return (
    <Shell title="Sign in" footer={<>New here? <Link to="/signup">Create a free account</Link></>}>
      <form onSubmit={submit} className="stack">
        <div className="field">
          <label htmlFor="si-email">Email</label>
          <input id="si-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <PasswordInput id="si-pw" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <p className="small-text"><Link to="/forgot-password">Forgot your password?</Link></p>
        {err && <p className="err" role="alert">{err}</p>}
        {unverified && <ResendButton email={email} label="Send the confirmation email again" />}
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
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.password !== f.again) return setErr('The two passwords do not match.');
    setBusy(true);
    try {
      const r = await signUp({ name: f.name, email: f.email, password: f.password });
      if (r?.needsVerification) setSent(r); else navigate('/chat');
    } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  if (sent) return <CheckEmail email={sent.email} emailSent={sent.emailSent} />;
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
        <p className="muted small-text">We will email you a link to confirm your address.</p>
        <button className="btn primary big" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
    </Shell>
  );
}

// The page the link in the confirmation email opens.
export function VerifyEmail() {
  const { acceptSession } = useAuth();
  const [state, setState] = useState('working');
  const [err, setErr] = useState('');
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const token = new URLSearchParams(window.location.search).get('token') || '';
    if (!token) { setState('failed'); setErr('This link is not complete. Open the link from your email again.'); return; }
    auth.verifyEmail(token)
      .then((r) => acceptSession(r))
      .then(() => setState('done'))
      .catch((e) => { setErr(e.message); setState('failed'); });
  }, [acceptSession]);
  return (
    <Shell title={state === 'done' ? 'Email confirmed' : state === 'failed' ? 'We could not confirm your email' : 'Confirming your email...'}>
      {state === 'working' && <p>Please wait a moment.</p>}
      {state === 'done' && (
        <div className="stack">
          <p className="ok">Thank you! Your email is confirmed and you are signed in.</p>
          <Link to="/chat" className="btn primary big">Open the dictionary and chat</Link>
        </div>
      )}
      {state === 'failed' && (
        <div className="stack">
          <p className="err" role="alert">{err}</p>
          <p>Sign in with your email and password to get a new link.</p>
          <Link to="/signin" className="btn primary">Go to sign in</Link>
        </div>
      )}
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await auth.forgotPassword(email); setMsg(r.message); }
    catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  return (
    <Shell title="Forgot your password?" footer={<><Link to="/signin">Back to sign in</Link></>}>
      {msg ? (
        <div className="stack"><p className="ok" role="status">{msg}</p><p className="muted">The link works for 1 hour.</p></div>
      ) : (
        <form onSubmit={submit} className="stack">
          <p>Enter the email you signed up with. We will send you a link to choose a new password.</p>
          <div className="field">
            <label htmlFor="fp-email">Email</label>
            <input id="fp-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn primary big" disabled={busy}>{busy ? 'Sending...' : 'Send me the link'}</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { acceptSession } = useAuth();
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8) return setErr('Use at least 8 characters.');
    if (pw !== again) return setErr('The two passwords do not match.');
    setBusy(true);
    try { const r = await auth.resetPassword(token, pw); await acceptSession(r); navigate('/chat'); }
    catch (ex) { setErr(ex.message); setBusy(false); }
  };
  if (!token) {
    return (
      <Shell title="Choose a new password">
        <p className="err" role="alert">This link is not complete. Open the link from your email again, or ask for a new one.</p>
        <Link to="/forgot-password" className="btn">Ask for a new link</Link>
      </Shell>
    );
  }
  return (
    <Shell title="Choose a new password" footer={<Link to="/forgot-password">Need a new link?</Link>}>
      <form onSubmit={submit} className="stack">
        <PasswordInput id="rp-pw" label="New password" autoComplete="new-password" hint="At least 8 characters." value={pw} onChange={(e) => setPw(e.target.value)} />
        <PasswordInput id="rp-pw2" label="Type it again" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Saving...' : 'Save new password'}</button>
      </form>
    </Shell>
  );
}
