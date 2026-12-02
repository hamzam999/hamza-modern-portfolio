// Single route table. Project is client-lazy and SSR-eager: `import.meta.env.SSR` is a build-time constant,
// so the eager import drops out of the client main chunk but the prerendered HTML contains the page text.
import { createElement, lazy, type ComponentType } from 'react';
import Home from './Home';
import NotFound from './NotFound';
import Work from './Work';

// The SSR build awaits the page; the client build constant-folds this branch away, so Project is its own chunk.
const ProjectEager: ComponentType | null = import.meta.env.SSR ? (await import('./Project')).default : null;
// Client: once the chunk has loaded (preloadRoute runs before the curtain lifts) the page renders synchronously, so the
// engine's page init never runs on an empty Suspense fallback (that left the first case visit with 0 ScrollTriggers).
let ProjectLoaded: ComponentType | null = null;
const ProjectLazy = lazy(() => import('./Project').then((m) => { ProjectLoaded = m.default; return m; }));
const ProjectRoute: ComponentType = () => createElement(ProjectLoaded ?? ProjectLazy);
export const Project: ComponentType = import.meta.env.SSR && ProjectEager ? ProjectEager : ProjectRoute;

export interface AppRoute {
  path: string;
  Component: ComponentType;
}

export const ROUTES: readonly AppRoute[] = [
  { path: '/', Component: Home },
  { path: '/projects', Component: Work },
  { path: '/projects/:slug', Component: Project },
  { path: '*', Component: NotFound },
];

/** Starts loading the chunk a link target needs, so the curtain covers the fetch. Resolves for routes without a lazy chunk. */
export function preloadRoute(pathname: string): Promise<unknown> {
  if (/^\/projects\/[^/]+\/?$/.test(pathname)) return import('./Project').then((m) => { ProjectLoaded = m.default; });
  return Promise.resolve();
}
