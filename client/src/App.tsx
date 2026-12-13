import { useEffect, useState } from 'react';
import { api, type AuthUser } from './api.js';
import { LandingLoginPage } from './pages/LandingLoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { EditorPage } from './pages/EditorPage.js';
import { PublicProposalPage } from './pages/PublicProposalPage.js';

export function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const navigate = (nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    navigate('/');
  };

  // Public Client Proposal Route (/p/:slug) — never requires login
  if (path.startsWith('/p/')) {
    const slug = decodeURIComponent(path.slice(3).replace(/\/+$/, ''));
    return <PublicProposalPage slug={slug} onNavigate={navigate} />;
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading CloseRoom...
      </div>
    );
  }

  // Protected Founder Routes
  if (!user) {
    return (
      <LandingLoginPage
        onLoginSuccess={(u) => setUser(u)}
        onNavigate={navigate}
      />
    );
  }

  if (path.startsWith('/edit/')) {
    const id = decodeURIComponent(path.slice(6).replace(/\/+$/, ''));
    return <EditorPage proposalId={id} onNavigate={navigate} />;
  }

  if (path === '/dashboard' || path === '/') {
    return <DashboardPage user={user} onNavigate={navigate} onLogout={handleLogout} />;
  }

  return <DashboardPage user={user} onNavigate={navigate} onLogout={handleLogout} />;
}

