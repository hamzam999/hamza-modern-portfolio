import { StrictMode } from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { Engine } from './engine/react';
import { LocaleRoot } from './i18n/react';
import { splitPath } from './i18n/locales';
import { loadPack } from './i18n/packs';
import './styles/app.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const tree = (
  <StrictMode>
    <BrowserRouter>
      <LocaleRoot>
        <App />
        <Engine />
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
