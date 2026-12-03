import { StrictMode, useEffect, useState, type ComponentType } from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { LocaleRoot } from './i18n/react';
import { splitPath } from './i18n/locales';
import { loadPack } from './i18n/packs';
import './styles/app.css';

// The animation engine (GSAP, ScrollTrigger, SplitText, Lenis and the page motion) is its own chunk. Its download starts now, in parallel
// with the language pack and hydration, and it boots once the page has hydrated, so none of it sits on the critical path of the first render.
const engineModule = import('./engine/react');

/** Mounts the engine after the first client render (renders nothing, so the server markup still matches). */
function EngineLoader() {
  const [Engine, setEngine] = useState<ComponentType | null>(null);
  useEffect(() => {
    let live = true;
    void engineModule.then((m) => { if (live) setEngine(() => m.Engine); });
    return () => { live = false; };
  }, []);
  return Engine ? <Engine /> : null;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const tree = (
  <StrictMode>
    <BrowserRouter>
      <LocaleRoot>
        <App />
        <EngineLoader />
      </LocaleRoot>
    </BrowserRouter>
  </StrictMode>
);

// The language pack of the URL is loaded first (it was preloaded in the page's head), so the first render matches the prerendered HTML.
// Prerendered pages hydrate; the dev server (empty #root) renders from scratch. The English 404.html served at a /<lang>/ address is
// not that language's page, so it is rendered from scratch too.
const locale = splitPath(location.pathname).locale;
void loadPack(locale).then(() => {
  if (rootElement.hasChildNodes() && document.documentElement.lang === locale) {
    hydrateRoot(rootElement, tree);
  } else {
    createRoot(rootElement).render(tree);
  }
});
