import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth, tokenStore } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [access, setAccess] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const r = await auth.me();
      if (!r.user && tokenStore.get()) tokenStore.clear(); // expired or invalid token
      setUser(r.user);
      setAccess(r.access);
    } catch { /* the site still works signed out */ }
    setReady(true);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const finish = async (r) => { tokenStore.set(r.token); await refresh(); return r.user; };
  const value = {
    user, access, setAccess, ready, refresh,
    signIn: async (b) => finish(await auth.signIn(b)),
    // Returns the user if the account is ready, or { needsVerification } when an email link must be opened first.
    signUp: async (b) => { const r = await auth.signUp(b); return r.token ? finish(r) : r; },
    acceptSession: finish,
    signUpAdmin: async (b) => finish(await auth.signUpAdmin(b)),
    signOut: () => { tokenStore.clear(); setUser(null); refresh(); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const Eye = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOff = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

// Password box with the show/hide "eye" button.
export function PasswordInput({ id, label, value, onChange, autoComplete = 'current-password', hint }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} required maxLength={200} />
        <button type="button" className="eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}
