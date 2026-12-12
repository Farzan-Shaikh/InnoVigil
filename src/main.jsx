import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/index.css';
import App from './App.jsx';
import { shouldPlayIntro } from './components/loader/introSession.js';
import { clearChunkReloadFlag } from './lib/chunkReload.js';

// Missing route chunks (a redeploy while this tab was open) are handled by
// RouteErrorBoundary, which reloads once. There is deliberately no global
// vite:preloadError reload: a failed hover prefetch must not reload the page.
window.addEventListener('load', () => setTimeout(clearChunkReloadFlag, 4000), { once: true });

// Hide page content before the first paint when the startup sequence will play,
// so nothing flashes underneath it (the layout itself is unchanged).
if (shouldPlayIntro()) document.documentElement.dataset.intro = 'playing';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
