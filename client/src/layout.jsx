import { Link } from './router.jsx';
import { useAuth } from './auth.jsx';

const PHONE = '0802 863 8349';
const WHATSAPP = 'https://wa.me/2347067584686';
const EMAIL = 'info@frankiecode.org.ng';
const SITE = 'https://www.frankiecode.org.ng';

export function Header() {
  const { user, signOut } = useAuth();
  return (
    <header className="site-header">
      <div className="bar">
        <Link to="/" className="brand">
          <span className="chip"><img src="/logo-icon.png" alt="" width="40" height="40" /></span>
          <span className="brand-text"><strong>Tiv People</strong><small>Learn and Speak Tiv with WASEM (Tiv Assistant)</small></span>
        </Link>
        <nav aria-label="Main">
          <a href="/#community">Community</a>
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
          <p>Learn and Speak Tiv with WASEM (Tiv Assistant), our learning assistant. Words are collected from Tiv speakers and cultural groups and checked by speakers.</p>
        </div>
        <div>
          <h3>Developed by</h3>
          <p>
            <a href={SITE} target="_blank" rel="noopener noreferrer"><strong>FrankieCode Solutions</strong></a> (www.frankiecode.org.ng)
          </p>
          <p>IT solutions, web and software development, cyber security, digital skills training, and graphics and branding. ...we fix it.</p>
        </div>
        <div>
          <h3>Partner or invest</h3>
          <p>Want to support Tiv language preservation as a partner, sponsor or investor?</p>
          <p>
            <a href={`mailto:${EMAIL}?subject=${encodeURIComponent('Tiv People: partnership')}`}>{EMAIL}</a><br />
            <a href={`${WHATSAPP}?text=${encodeURIComponent('Hello, I am interested in Tiv People.')}`} target="_blank" rel="noopener noreferrer">WhatsApp 0706 758 4686</a><br />
            <a href="tel:+2348028638349">Call {PHONE}</a>
          </p>
        </div>
      </div>
      <p className="legal">&copy; {new Date().getFullYear()} FrankieCode Solutions Limited. All rights reserved. RC 7172739.</p>
    </footer>
  );
}
