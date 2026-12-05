import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ErrorBoundary } from '../components/ErrorBoundary';

const TITLES: Record<string, string> = {
  '/': 'Behrend Stadium — JE Dunn concept proposal',
  '/construction': 'Construction time machine — Behrend Stadium',
  '/tour': 'Virtual tour — Behrend Stadium',
  '/financials': 'Financials — Behrend Stadium',
  '/why-je-dunn': 'Why JE Dunn — Behrend Stadium',
  '/proposal': 'Final proposal — Behrend Stadium',
  '/sources': 'Sources & assumptions — Behrend Stadium',
  '/privacy': 'Privacy Policy — Behrend Stadium',
};

export function App() {
  const loc = useLocation();
  useEffect(() => {
    document.title = TITLES[loc.pathname] ?? 'Behrend Stadium — concept proposal';
    if (!loc.search.includes('stop=') && !loc.hash) window.scrollTo({ top: 0 });
  }, [loc.pathname, loc.search, loc.hash]);
  const immersive = loc.pathname === '/tour';
  return (
    <div className={`app ${immersive ? 'app--immersive' : ''}`}>
      <a className="skip-link" href="#main" onClick={(e) => {
        e.preventDefault();
        document.getElementById('main')?.focus();
      }}>
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      {!immersive && <Footer />}
    </div>
  );
}
