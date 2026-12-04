import { StrictMode } from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { attachStorageSync, useGame } from './game/store';
import { activeLocale, loadPack } from './i18n/packs';
import './styles/app.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}
const root = rootElement;

const tree = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

/** A non-English page loads its language pack (one chunk, preloaded in the page's HTML) before it hydrates, so the first render matches the prerendered text. */
async function start() {
  await loadPack(activeLocale(window.location.pathname)).catch(() => undefined);
  // Prerendered pages hydrate; the dev server (empty #root) renders from scratch.
  if (root.hasChildNodes()) {
    hydrateRoot(root, tree);
  } else {
    createRoot(root).render(tree);
  }

  // Persisted state loads after hydration so server and client markup match (plan 4.2).
  void useGame.persist.rehydrate();
  attachStorageSync(window);

  if (import.meta.env.VITE_TEST_HOOKS === 'true') {
    void import('./game/testHooks').then((m) => m.installTestHooks());
  }
}
void start();
