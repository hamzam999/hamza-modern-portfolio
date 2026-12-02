// Single route table. Project is client-lazy and SSR-eager: `import.meta.env.SSR` is a build-time constant,
// so the eager import drops out of the client main chunk but the prerendered HTML contains the page text.
import { lazy, type ComponentType } from 'react';
import Home from './Home';
import NotFound from './NotFound';
import Work from './Work';

// The SSR build awaits the page; the client build constant-folds this branch away, so Project is its own chunk.
const ProjectEager: ComponentType | null = import.meta.env.SSR ? (await import('./Project')).default : null;
export const Project: ComponentType = import.meta.env.SSR && ProjectEager ? ProjectEager : lazy(() => import('./Project'));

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
  if (/^\/projects\/[^/]+\/?$/.test(pathname)) return import('./Project');
  return Promise.resolve();
}
