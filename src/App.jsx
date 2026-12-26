import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { supabase, configurationReady } from './lib/supabase';
import { api } from './lib/api';
import Portfolio from './pages/Portfolio';
import Login from './pages/Login';
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  const [session, setSession] = useState(null);
  const [identity, setIdentity] = useState({ status: 'loading', role: null });
  const [authError, setAuthError] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  async function loadPortfolio() {
    setLoading(true); setLoadError('');
    try { setSnapshot(await api('/api/portfolio')); }
    catch (error) { setLoadError(error.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadPortfolio(); }, []);
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setIdentity({ status: 'loading', role: null });
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let cancelled = false;
    if (session) api('/api/me', { token: session.access_token }).then(data => {
      if (!cancelled) setIdentity({ status: 'ready', role: data.role, userId: session.user.id });
    }).catch(error => {
      if (!cancelled) setIdentity({ status: 'error', role: null, error: error.message, userId: session.user.id });
    });
    return () => { cancelled = true; };
  }, [session]);
  const currentIdentity = !session ? { status: 'ready', role: null }
    : identity.userId === session.user.id ? identity : { status: 'loading', role: null };
  async function signOut() {
    setAuthError('');
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header"><Link className="brand" to="/">Y<span>.</span></Link>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>Overview</NavLink><NavLink to="/projects">Projects</NavLink>
        <NavLink to="/experience">Experience</NavLink><NavLink to="/achievements">Achievements</NavLink>
        <NavLink to="/hobbies">Hobbies</NavLink><NavLink to="/profile">About</NavLink>
      </nav>
      <div className="account">{session ? <><span className="role">{currentIdentity.role || 'Account'}</span>
        {currentIdentity.role === 'admin' && <NavLink to="/admin">Edit portfolio</NavLink>}
        <button className="text-button" onClick={signOut}>Sign out</button></> : <Link to="/login">Sign in ↗</Link>}</div>
    </header>
    <main id="main">
      {!configurationReady && <div className="notice">Setup required: configure the frontend and API environment variables. See README.md.</div>}
      {authError && <p role="alert" className="notice error">{authError}</p>}
      <Routes>
        <Route path="/login" element={<Login session={session} identity={currentIdentity} />} />
        <Route path="/admin" element={<><Suspense fallback={<p className="page-status" role="status">Loading editor…</p>}><Admin session={session} identity={currentIdentity} snapshot={snapshot} onSaved={setSnapshot} onReload={loadPortfolio} /></Suspense>{loadError && <p className="notice error" role="alert">{loadError}</p>}</>} />
        {['/', '/profile', '/projects', '/experience', '/achievements', '/hobbies'].map(path =>
          <Route key={path} path={path} element={loading ? <p className="page-status" role="status">Loading portfolio…</p> : loadError ?
            <div className="page-status" role="alert"><p>{loadError}</p><button onClick={loadPortfolio}>Try again</button></div> : <Portfolio content={snapshot?.content} />} />)}
        <Route path="*" element={<section className="page-status"><h1>Page not found</h1><Link to="/">Back to the portfolio</Link></section>} />
      </Routes>
    </main>
    <footer><span>© {new Date().getFullYear()} {snapshot?.content.profile.name || 'Portfolio'}</span><span>Always learning. Always building.</span></footer>
  </>;
}
