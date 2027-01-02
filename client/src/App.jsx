import { useEffect } from 'react';
import { AuthProvider } from './auth.jsx';
import { usePath, navigate } from './router.jsx';
import { Header, Footer } from './layout.jsx';
import Landing from './Landing.jsx';
import Chat from './Chat.jsx';
import Admin from './Admin.jsx';
import Festive from './Festive.jsx';
import Promo from './Promo.jsx';
import { GamesHome, AyoGame, DaaGame } from './Games.jsx';
import { FamilyList, FamilyTree } from './Family.jsx';
import { SignIn, SignUp, VerifyEmail, ForgotPassword, ResetPassword } from './AuthPages.jsx';

// Each page gets its own title, description and address for search engines and for link previews.
const META = {
  '/': ['Tiv People | Learn the Tiv Language, Tiv Dictionary, Culture and Family Trees', 'Tiv People: learn and speak the Tiv language with WASEM, a free Tiv dictionary and learning assistant. Explore Tiv culture, history, family trees and community.'],
  '/chat': ['Chat with WASEM | Learn Tiv Online | Tiv People', 'Ask WASEM anything in Tiv or English. Learn Tiv words, greetings and phrases with a free Tiv dictionary and learning assistant.'],
  '/games': ['Tiv Board Games | Aterataa kaa (Ayo) and Daa (Draughts) | Tiv People', 'Play Aterataa kaa (Ayo) and Daa (draughts), two traditional Tiv board games, free online against the computer or a friend.'],
  '/games/ayo': ['Play Aterataa kaa (Ayo) Online | Tiv People', 'Play Aterataa kaa, the Tiv seed-sowing game also known as Ayo, free against the computer or a friend.'],
  '/games/daa': ['Play Daa (Draughts) Online | Tiv People', 'Play Daa, draughts on an 8 by 8 board, free against the computer or a friend.'],
  '/family': ['Tiv Family Trees | Trace Your Roots | Tiv People', 'Build a private Tiv family tree and trace your roots at home and in the diaspora. Only members of your family can see the names inside.'],
  '/signup': ['Join Tiv People Free | Create an Account', 'Create a free Tiv People account to chat with WASEM, add Tiv words, join the community and build your family tree.'],
  '/signin': ['Sign in | Tiv People', 'Sign in to Tiv People.'],
};
function usePageMeta(path) {
  useEffect(() => {
    const key = path.startsWith('/family/') ? '/family' : path;
    const [title, desc] = META[key] || META['/'];
    document.title = path.startsWith('/family/') ? 'Family tree | Tiv People' : title;
    const set = (sel, attr, val) => { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, val); };
    set('meta[name="description"]', 'content', desc);
    set('meta[property="og:title"]', 'content', document.title);
    set('meta[property="og:description"]', 'content', desc);
    const url = `https://tivpeople.net.ng${META[key] ? key : '/'}`;
    set('link[rel="canonical"]', 'href', path.startsWith('/family/') ? 'https://tivpeople.net.ng/family' : url);
    set('meta[property="og:url"]', 'content', url);
    // Private pages are kept out of search results.
    let r = document.head.querySelector('meta[name="robots"]');
    const hide = ['/admin', '/verify-email', '/reset-password', '/forgot-password'].includes(path) || path.startsWith('/family/');
    if (r) r.setAttribute('content', hide ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1');
  }, [path]);
}

function Pages() {
  const path = usePath().replace(/\/+$/, '') || '/';
  usePageMeta(path);
  useEffect(() => { if (window.location.hash === '#admin') navigate('/admin'); }, []); // old admin link
  if (path === '/games') return <GamesHome />;
  if (path === '/games/ayo') return <AyoGame />;
  if (path === '/games/daa') return <DaaGame />;
  if (path === '/family') return <FamilyList />;
  if (path.startsWith('/family/')) return <FamilyTree key={path} slug={decodeURIComponent(path.slice(8))} />;
  if (path === '/chat') return <Chat />;
  if (path === '/signin') return <SignIn />;
  if (path === '/signup') return <SignUp />;
  if (path === '/verify-email') return <VerifyEmail />;
  if (path === '/forgot-password') return <ForgotPassword />;
  if (path === '/reset-password') return <ResetPassword />;
  if (path === '/admin') return <Admin />;
  return <Landing />;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="app">
        <Header />
        <main id="content"><Pages /></main>
        <Footer />
        <Festive />
        <Promo />
      </div>
    </AuthProvider>
  );
}
