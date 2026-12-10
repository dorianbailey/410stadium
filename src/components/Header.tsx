import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { prefetchPage } from '../app/pages';

const NAV = [
  { to: '/construction', label: 'Construction' },
  { to: '/tour', label: 'Virtual tour' },
  { to: '/why-je-dunn', label: 'Why JE Dunn' },
  { to: '/financials', label: 'Financials' },
];

export function ProjectMark() {
  return (
    <svg className="mark" viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="8" fill="#041e42" />
      <path d="M8 34 L18 18 L24 26 L30 16 L40 34 Z" fill="#1d65a6" />
      <rect x="8" y="34" width="32" height="4" fill="#ffffff" />
      <path d="M14 30 h20" stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
}

/** Start loading a page's code as soon as the visitor shows intent to open it. */
const intent = (to: string) => ({
  onPointerEnter: () => prefetchPage(to),
  onFocus: () => prefetchPage(to),
  onTouchStart: () => prefetchPage(to),
});

export function Header() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Behrend Stadium concept — home">
          <ProjectMark />
          <span>
            <strong>Behrend Stadium</strong>
            <small>JE Dunn concept proposal</small>
          </span>
        </Link>
        <button className="menu-btn" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
          <span className="visually-hidden">{open ? 'Close menu' : 'Open menu'}</span>
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>
        <nav id="site-nav" className={`site-nav ${open ? 'is-open' : ''}`} aria-label="Primary">
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} className={({ isActive }) => (isActive ? 'active' : '')} {...intent(n.to)}>
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Link to="/proposal" className="btn btn--accent header-cta" {...intent('/proposal')}>
            Review proposal
          </Link>
        </nav>
      </div>
    </header>
  );
}
