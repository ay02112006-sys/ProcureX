import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api, errorText, useLoad } from '../api/client';
import { Brand, LoadState, Notice } from './Ui';

const icons = {
  '/app': 'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm9 0h7v-9h-7v9Zm0-16v5h7V4h-7Z',
  '/app/rfqs': 'M6 3h9l4 4v14H6V3Zm8 1.5V8h3.5M9 12h7M9 15.5h7M9 19h4',
  '/app/orders': 'M5 7h14l-1 13H6L5 7Zm3-1a4 4 0 0 1 8 0',
  '/app/prices': 'M4 19V5m0 14h16M8 15l3-4 3 2 5-6',
  '/app/suppliers': 'M3 10l2-6h14l2 6M4 10v10h16V10M9 20v-6h6v6',
  '/app/items': 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9l8-4.5M12 12v9M12 12L4 7.5'
};

function Icon({ to }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={icons[to]} />
    </svg>
  );
}

const groups = [
  [['Overview', '/app']],
  [
    ['RFQ history', '/app/rfqs'],
    ['Purchase orders', '/app/orders'],
    ['Price history', '/app/prices']
  ],
  [
    ['Suppliers', '/app/suppliers'],
    ['Items', '/app/items']
  ]
];

export default function Layout() {
  const user = useLoad('/auth/me');
  const [expired, setExpired] = useState(false);
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    function ended() {
      setExpired(true);
    }
    window.addEventListener('session-ended', ended);
    return () => window.removeEventListener('session-ended', ended);
  }, []);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  async function logout() {
    try {
      await api.post('/auth/logout');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(errorText(err));
    }
  }
  if (expired) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!user.data)
    return (
      <main className="standalone">
        <Brand />
        <LoadState state={user} />
      </main>
    );
  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Brand to="/app" tone="dark" />
          <button
            className="menu-button button"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
          >
            Menu
          </button>
        </div>
        <div className={'sidebar-body ' + (menu ? 'show' : '')}>
          <Link to="/app/rfqs/new" className="button primary side-create">
            + Create RFQ
          </Link>
          <nav aria-label="Buyer navigation">
            {groups.map((group, i) => (
              <div className="nav-group" key={i}>
                {group.map(([label, to]) => (
                  <NavLink key={to} to={to} end={to === '/app'}>
                    <Icon to={to} />
                    {label}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
          <div className="account">
            <span className="avatar">{user.data.name[0].toUpperCase()}</span>
            <div>
              <strong>{user.data.name}</strong>
              <button className="text-button" onClick={logout}>
                Log out
              </button>
            </div>
          </div>
        </div>
      </aside>
      <main className="main">
        <Notice>{error}</Notice>
        <Outlet context={user.data} />
      </main>
    </div>
  );
}
