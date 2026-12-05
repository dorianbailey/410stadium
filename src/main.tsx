import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import './styles/tokens.css';
import './styles/global.css';
import { livePose, useTour, useViewer } from './state/viewerState';
import { tourBus } from './features/tour/tourBus';

// Exposed for scripted QA and the demo route (read/write UI state only; no data collection).
Object.assign(window, { __viewer: useViewer, __tour: useTour, __livePose: livePose, __tourGo: (id: string) => tourBus.goTo(id) });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
