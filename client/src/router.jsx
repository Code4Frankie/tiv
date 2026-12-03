import { useEffect, useState } from 'react';

// A tiny router: real paths (/chat, /signin ...) with the browser's history, no extra library.
export function navigate(to) {
  window.history.pushState({}, '', to);
  window.dispatchEvent(new Event('navigate'));
  window.scrollTo(0, 0);
}

export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const f = () => setPath(window.location.pathname);
    window.addEventListener('popstate', f);
    window.addEventListener('navigate', f);
    return () => { window.removeEventListener('popstate', f); window.removeEventListener('navigate', f); };
  }, []);
  return path;
}

export function Link({ to, children, ...rest }) {
  const go = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={go} {...rest}>{children}</a>;
}
