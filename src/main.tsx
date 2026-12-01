import { StrictMode } from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { Engine } from './engine/react';
import './styles/app.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const tree = (
  <StrictMode>
    <BrowserRouter>
      <App />
      <Engine />
    </BrowserRouter>
  </StrictMode>
);

// Prerendered pages hydrate; the dev server (empty #root) renders from scratch.
if (rootElement.hasChildNodes()) {
  hydrateRoot(rootElement, tree);
} else {
  createRoot(rootElement).render(tree);
}
