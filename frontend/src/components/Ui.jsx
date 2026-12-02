import React from 'react';
import { Link } from 'react-router-dom';
const logoDark = new URL('../assets/logo-dark.png', import.meta.url).href;
const logoLight = new URL('../assets/logo-light.png', import.meta.url).href;

// tone="dark" is for navy surfaces and uses the white wordmark; the default suits light surfaces.
export function Brand({ to = '/', tone = 'light' }) {
  return (
    <Link className="brand" to={to} aria-label="ProcureX home">
      <img src={tone === 'dark' ? logoDark : logoLight} alt="ProcureX" width="150" height="29" />
    </Link>
  );
}

export function Heading({ title, children, action }) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function Notice({ children, success = false }) {
  if (!children) return null;
  return (
    <p
      className={'notice ' + (success ? 'positive' : 'negative')}
      role={success ? 'status' : 'alert'}
    >
      {children}
    </p>
  );
}

export function LoadState({ state }) {
  if (state.error)
    return (
      <div>
        <Notice>{state.error}</Notice>
        <button className="button" onClick={state.reload}>
          Try again
        </button>
      </div>
    );
  return (
    <p className="muted" role="status">
      Loading…
    </p>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function Badge({ value }) {
  return (
    <span className={'badge ' + value.toLowerCase()}>
      <i aria-hidden="true" />
      {value}
    </span>
  );
}

export function money(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(paise / 100);
}

export function dateTime(value, short = false) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(short ? {} : { year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }).format(new Date(value));
}

export function localDate(days = 3) {
  const date = new Date(Date.now() + days * 86400000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
