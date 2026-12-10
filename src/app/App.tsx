import { useEffect } from 'react';
import { Outlet, useLocation, useNavigation, useNavigationType } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LoadingState } from '../components/LoadingState';
import { prefetchAllWhenIdle } from './pages';
import ROUTES from '../data/routes.json';

const TITLES: Record<string, string> = Object.fromEntries(ROUTES.map((r) => [r.path, r.title]));

function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#main"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById('main')?.focus();
      }}
    >
      Skip to content
    </a>
  );
}

/** Slim bar under the header while the next page's code is still downloading (appears after a short delay). */
function RouteProgress() {
  const busy = useNavigation().state !== 'idle';
  return <div className="route-progress" data-active={busy ? 'true' : 'false'} aria-hidden="true" />;
}

export function App() {
  const loc = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    document.title = TITLES[loc.pathname.replace(/(.)\/+$/, '$1')] ?? 'Page not found — Behrend Stadium';
  }, [loc.pathname]);
  // New page → start at the top. Query-only changes (the timeline writing ?m=) don't scroll, and
  // back/forward keeps the browser's own position.
  useEffect(() => {
    if (navType !== 'POP' && !loc.search.includes('stop=')) window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname]);
  // After the first page settles, load the other pages' code in idle time so menu clicks are instant.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => prefetchAllWhenIdle(loc.pathname), []);
  const immersive = loc.pathname === '/tour';
  return (
    <div className={`app ${immersive ? 'app--immersive' : ''}`}>
      <SkipLink />
      <Header />
      <RouteProgress />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      {!immersive && <Footer />}
    </div>
  );
}

/** Shown only on a first visit straight to a lazily loaded page, while its code arrives. */
export function BootFallback() {
  return (
    <div className="app">
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1}>
        <LoadingState label="Loading page…" />
      </main>
    </div>
  );
}
