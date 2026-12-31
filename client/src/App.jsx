import { useEffect } from 'react';
import { AuthProvider } from './auth.jsx';
import { usePath, navigate } from './router.jsx';
import { Header, Footer } from './layout.jsx';
import Landing from './Landing.jsx';
import Chat from './Chat.jsx';
import Admin from './Admin.jsx';
import Festive from './Festive.jsx';
import Promo from './Promo.jsx';
import { FamilyList, FamilyTree } from './Family.jsx';
import { SignIn, SignUp, VerifyEmail, ForgotPassword, ResetPassword } from './AuthPages.jsx';

function Pages() {
  const path = usePath().replace(/\/+$/, '') || '/';
  useEffect(() => { if (window.location.hash === '#admin') navigate('/admin'); }, []); // old admin link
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
