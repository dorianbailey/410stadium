import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter } from 'react-router-dom';
import { App } from './App';
import { LoadingState } from '../components/LoadingState';
import { RouteError } from '../components/ErrorBoundary';
import Home from '../pages/Home';

const Construction = lazy(() => import('../pages/Construction'));
const Tour = lazy(() => import('../pages/Tour'));
const Financials = lazy(() => import('../pages/Financials'));
const WhyJEDunn = lazy(() => import('../pages/WhyJEDunn'));
const Proposal = lazy(() => import('../pages/Proposal'));
const Sources = lazy(() => import('../pages/Sources'));
const Privacy = lazy(() => import('../pages/Privacy'));
const NotFound = lazy(() => import('../pages/NotFound'));

const wrap = (n: ReactNode) => <Suspense fallback={<LoadingState label="Loading page…" />}>{n}</Suspense>;

// Hash routing keeps deep links and reloads working on GitHub Pages (https://410stadium.com/#/tour).
export const router = createHashRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home /> },
      { path: 'construction', element: wrap(<Construction />) },
      { path: 'tour', element: wrap(<Tour />) },
      { path: 'financials', element: wrap(<Financials />) },
      { path: 'why-je-dunn', element: wrap(<WhyJEDunn />) },
      { path: 'proposal', element: wrap(<Proposal />) },
      { path: 'sources', element: wrap(<Sources />) },
      { path: 'privacy', element: wrap(<Privacy />) },
      { path: '*', element: wrap(<NotFound />) },
    ],
  },
]);
