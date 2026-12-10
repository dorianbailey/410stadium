import type { ComponentType } from 'react';

type PageModule = { default: ComponentType };

/**
 * One loader per lazily loaded page. The router uses these for route-level code splitting, and
 * prefetching calls the same functions: a module is only fetched and evaluated once, so a page
 * that was prefetched opens without waiting for the network.
 */
export const PAGE_LOADERS: Record<string, () => Promise<PageModule>> = {
  '/construction': () => import('../pages/Construction'),
  '/tour': () => import('../pages/Tour'),
  '/why-je-dunn': () => import('../pages/WhyJEDunn'),
  '/financials': () => import('../pages/Financials'),
  '/proposal': () => import('../pages/Proposal'),
  '/sources': () => import('../pages/Sources'),
  '/privacy': () => import('../pages/Privacy'),
  '*': () => import('../pages/NotFound'),
};

/** Fetch a page's code ahead of a likely click (hover, focus or touch on a link to it). */
export function prefetchPage(to: string): void {
  const path = to.split(/[?#]/)[0];
  const load = PAGE_LOADERS[path];
  if (load) void load().catch(() => undefined);
}

/** Order used for idle prefetching: the header's pages first. */
const IDLE_ORDER = ['/construction', '/tour', '/why-je-dunn', '/financials', '/proposal', '/sources', '/privacy'];

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

/**
 * Once the current page has settled, quietly load the other pages' code one at a time in idle
 * moments, so later clicks open instantly. Skipped when the browser asks to save data.
 */
export function prefetchAllWhenIdle(current: string): () => void {
  if ((navigator as SaveDataNavigator).connection?.saveData) return () => undefined;
  const w = window as IdleWindow;
  const idle = (cb: () => void) => (w.requestIdleCallback ? w.requestIdleCallback(cb, { timeout: 4000 }) : window.setTimeout(cb, 300));
  let cancelled = false;
  const queue = IDLE_ORDER.filter((p) => p !== current);
  const next = () => {
    if (cancelled) return;
    const p = queue.shift();
    if (!p) return;
    PAGE_LOADERS[p]()
      .catch(() => undefined)
      .then(() => idle(next));
  };
  const start = window.setTimeout(() => idle(next), 1500);
  return () => {
    cancelled = true;
    window.clearTimeout(start);
  };
}
