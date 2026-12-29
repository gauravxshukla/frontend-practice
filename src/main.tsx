import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './lib/migrateStorage';
import App from './app/App';

// After a deploy the old hashed chunks are gone; reload once to pick up the new build.
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem('fp:preload-reload')) return;
  sessionStorage.setItem('fp:preload-reload', '1');
  location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
