import { createBrowserRouter } from 'react-router-dom';
import { App, BootFallback } from './App';
import { RouteError } from '../components/ErrorBoundary';
import { PAGE_LOADERS } from './pages';
import Home from '../pages/Home';

// Route-level lazy loading: on a link click the router fetches the next page's code while the
// current page stays on screen, then switches in one step (no "Loading page…" spinner flash).
const page = (path: string) => async () => ({ Component: (await PAGE_LOADERS[path]()).default });

/** Clean URLs (https://410stadium.com/construction). GitHub Pages serves a copy of index.html
 *  for each route (see scripts/route-pages.mjs) and 404.html for anything else. */
export function createAppRouter() {
  return createBrowserRouter([
    {
      path: '/',
      element: <App />,
      errorElement: <RouteError />,
      hydrateFallbackElement: <BootFallback />,
      children: [
        { index: true, element: <Home /> },
        { path: 'construction', lazy: page('/construction') },
        { path: 'tour', lazy: page('/tour') },
        { path: 'financials', lazy: page('/financials') },
        { path: 'why-je-dunn', lazy: page('/why-je-dunn') },
        { path: 'proposal', lazy: page('/proposal') },
        { path: 'sources', lazy: page('/sources') },
        { path: 'privacy', lazy: page('/privacy') },
        { path: '*', lazy: page('*') },
      ],
    },
  ]);
}

/**
 * Links from before the switch looked like https://410stadium.com/#/construction?m=21.
 * Rewrite them to the clean form in place (no reload) before the router reads the address, both on
 * page load and when such a link is opened while already on the site (a same-page #fragment change,
 * which fires popstate). Must run before createAppRouter() so this popstate listener runs before
 * the router's own.
 */
export function installLegacyHashRedirect(): void {
  const upgrade = () => {
    const { hash } = window.location;
    if (hash.startsWith('#/')) window.history.replaceState(window.history.state, '', hash.slice(1) || '/');
  };
  upgrade();
  window.addEventListener('popstate', upgrade);
}
