import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, errorText } from '../api/client';
import { Brand, Notice } from '../components/Ui';

export default function Auth({ signup = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (signup) {
        await api.post('/auth/signup', data);
        navigate('/login', { state: { registered: true, email: data.email } });
      } else {
        await api.post('/auth/login', data);
        navigate(location.state?.from || '/app', { replace: true });
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Brand tone="dark" />
        <div className="auth-pitch">
          <h2>Every supplier quote, side by side.</h2>
          <p>Share one link, collect prices and delivery times, and order from the best quote.</p>
        </div>
      </aside>
      <main className="auth-form">
        <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {signup
            ? 'Set up a buyer workspace for your kitchen.'
            : 'Log in to your buyer workspace.'}
        </p>
        <Notice success>
          {location.state?.registered && 'Account created. Log in to continue.'}
        </Notice>
        <form onSubmit={submit} className="form-stack">
          {signup && (
            <label>
              Buyer or kitchen name
              <input name="name" autoComplete="organization" maxLength="80" required />
            </label>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={location.state?.email || ''}
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              minLength={signup ? 8 : 1}
              required
            />
            {signup && <small>Use at least 8 characters.</small>}
          </label>
          <Notice>{error}</Notice>
          <button className="button primary" disabled={busy}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {signup ? 'Already registered? ' : 'New to ProcureX? '}
          <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </main>
    </div>
  );
}
