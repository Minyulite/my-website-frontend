import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function Login({ session, identity }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setMode('update');
    });
    return () => subscription.unsubscribe();
  }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (!supabase) throw new Error('Authentication is not configured yet.');
      let result;
      if (mode === 'update') result = await supabase.auth.updateUser({ password });
      else if (mode === 'reset') result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
      else if (mode === 'signup') result = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/login` } });
      else result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      setPassword('');
      setMessage(mode === 'reset' ? 'If this account exists, a reset link will arrive by email.' : mode === 'signup' ? 'Check your email to confirm your account. New accounts have viewer access.' : mode === 'update' ? 'Password updated. You can return to your portfolio.' : 'Signed in successfully.');
      if (mode === 'update') setMode('signin');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  function changeMode(next) { setMode(next); setError(''); setMessage(''); setPassword(''); }
  return <section className="auth-page"><p className="eyebrow">Your account</p><h1>{mode === 'signup' ? 'Join as a viewer.' : mode === 'reset' || mode === 'update' ? 'Reset your password.' : 'Welcome back.'}</h1>
    {error && <p className="notice error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}
    {session && mode !== 'update' ? <div><p>You’re signed in as {session.user.email}.</p>
      {identity.status === 'loading' ? <p role="status">Checking permissions…</p> : identity.status === 'error' ? <p role="alert">{identity.error}</p> : <p>Your role: {identity.role}.</p>}
      <Link className="button" to={identity.role === 'admin' ? '/admin' : '/'}>{identity.role === 'admin' ? 'Open editor' : 'View portfolio'}</Link></div> : <>
      <form onSubmit={submit}>
        {mode !== 'update' && <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>}
        {mode !== 'reset' && <label>Password<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} minLength={mode === 'signin' ? undefined : 12} required /></label>}
        <button disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create viewer account' : mode === 'reset' ? 'Send reset link' : mode === 'update' ? 'Save password' : 'Sign in'}</button>
      </form>
      {mode !== 'update' && <div className="auth-switch"><button className="text-button" onClick={() => changeMode(mode === 'signup' ? 'signin' : 'signup')}>{mode === 'signup' ? 'Already have an account? Sign in' : 'Create a viewer account'}</button><button className="text-button" onClick={() => changeMode(mode === 'reset' ? 'signin' : 'reset')}>{mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}</button></div>}
    </>}
    <p className="muted">The portfolio is public. Only the owner’s admin account can edit content.</p>
  </section>;
}
