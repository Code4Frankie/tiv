import { useEffect, useState } from 'react';
import { Link, usePath } from './router.jsx';
import { useAuth } from './auth.jsx';

const PHONE = '0802 863 8349';
const WHATSAPP = 'https://wa.me/2347067584686';
const EMAIL = 'info@frankiecode.org.ng';
const SITE = 'https://www.frankiecode.org.ng';

export function Header() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const path = usePath();
  useEffect(() => { setOpen(false); }, [path]);
  const close = () => setOpen(false);
  return (
    <header className="site-header">
      <div className="bar">
        <Link to="/" className="brand">
          <span className="chip"><img src="/logo-icon.png" alt="" width="40" height="40" /></span>
          <span className="brand-text"><strong>Tiv People</strong><small>Learn and Speak Tiv with WASEM (Tiv Assistant)</small></span>
        </Link>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : 'Menu'}</button>
        <nav aria-label="Main" id="main-nav" className={open ? 'open' : ''} onClick={(e) => { if (e.target.closest('a,button')) close(); }}>
          <a href="/#community">Community</a>
          <Link to="/family">Family trees</Link>
          <Link to="/games">Games</Link>
          <a href="/#contribute">Add words</a>
          <a href="/#history">History</a>
          <Link to="/chat">Ask WASEM</Link>
          <a href="/#app" className="nav-app">Get the app</a>
          <a href="/#partner">Partner</a>
          {user ? (
            <>
              {user.role === 'admin' && <Link to="/admin">Admin</Link>}
              <span className="who" title={user.email}>{user.name.split(' ')[0]}</span>
              <button className="btn small" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/signin">Sign in</Link>
              <Link to="/signup" className="btn small primary">Sign up</Link>
            </>
          )}
        </nav>
      </div>
      <div className="anger" role="presentation" />
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="anger" role="presentation" />
      <div className="foot-grid">
        <div>
          <div className="foot-brand">
            <span className="chip"><img src="/logo-icon.png" alt="" width="40" height="40" /></span>
            <strong>Tiv People</strong>
          </div>
          <p>Learn and Speak Tiv with WASEM.</p>
        </div>
        <div>
          <h3>Developed by</h3>
          <p><a href={SITE} target="_blank" rel="noopener noreferrer"><strong>FrankieCode Solutions</strong></a> ...we fix it.</p>
        </div>
        <div>
          <h3>Partner or invest</h3>
                    <p>
            <a href={`mailto:${EMAIL}?subject=${encodeURIComponent('Tiv People: partnership')}`}>{EMAIL}</a><br />
            <a href={`${WHATSAPP}?text=${encodeURIComponent('Hello, I am interested in Tiv People.')}`} target="_blank" rel="noopener noreferrer">WhatsApp 0706 758 4686</a><br />
            <a href="tel:+2348028638349">Call {PHONE}</a>
          </p>
        </div>
      </div>
      <p className="legal">&copy; {new Date().getFullYear()} FrankieCode Solutions Limited. RC 7172739.</p>
    </footer>
  );
}
