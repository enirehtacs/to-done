import { useState } from 'react';
import { authMessage, resetPassword, signIn, signInEmail, signUpEmail } from '../lib/cloud.js';

export default function LoginScreen() {
  const [mode, setMode] = useState('in'); // in | up | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { tone: 'error' | 'ok', text }

  const run = async (fn, okText) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (okText) setMsg({ tone: 'ok', text: okText }); }
    catch (e) { setMsg({ tone: 'error', text: authMessage(e) }); }
    setBusy(false);
  };

  const submit = (e) => {
    e.preventDefault();
    if (mode === 'reset') return run(() => resetPassword(email), 'Check your inbox for a link to set a new password.');
    if (mode === 'up') return run(() => signUpEmail(email, password));
    return run(() => signInEmail(email, password));
  };

  const title = { in: 'Welcome back', up: 'Make your account', reset: 'Reset your password' }[mode];

  return (
    <div className="login">
      <div className="login-card">
        <div className="logo login-logo"><span className="logo-to">to</span> done<span className="logo-dot">.</span></div>
        <h1>{title}</h1>
        <p className="login-sub">
          {mode === 'up' ? 'Your own private space for every job, side hustle and adventure.' : mode === 'reset' ? 'We’ll email you a link.' : 'Sign in to see your tasks on any device.'}
        </p>

        <form onSubmit={submit} className="login-form">
          <label>
            <span>Email</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
          </label>
          {mode !== 'reset' && (
            <label>
              <span>Password</span>
              <input type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required minLength={6}
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'up' ? 'At least 6 characters' : ''} />
            </label>
          )}
          {msg && <div className={'login-msg is-' + msg.tone} role="status">{msg.text}</div>}
          <button className="btn-lime btn-big" disabled={busy}>
            {busy ? 'One sec…' : mode === 'up' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}
          </button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="login-or"><span>or</span></div>
            <button className="btn-ghost w-full login-google" disabled={busy} onClick={() => run(signIn)}>Continue with Google</button>
          </>
        )}

        <div className="login-links">
          {mode === 'in' && <><button onClick={() => { setMode('up'); setMsg(null); }}>New here? Create an account</button><button onClick={() => { setMode('reset'); setMsg(null); }}>Forgot password?</button></>}
          {mode !== 'in' && <button onClick={() => { setMode('in'); setMsg(null); }}>Already have an account? Sign in</button>}
        </div>
      </div>
    </div>
  );
}
