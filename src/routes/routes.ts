// Single route table. Project is client-lazy and SSR-eager: `import.meta.env.SSR` is a build-time constant,
// so the eager import drops out of the client main chunk but the prerendered HTML contains the page text.
import { createElement, lazy, type ComponentType } from 'react';
import Home from './Home';
import NotFound from './NotFound';
import Work from './Work';
import { loadPack } from '@/i18n/packs';
import { splitPath } from '@/i18n/locales';
import { ROUTE_PATTERNS } from './routeTable';

// The SSR build awaits the page; the client build constant-folds this branch away, so Project is its own chunk.
const ProjectEager: ComponentType | null = import.meta.env.SSR ? (await import('./Project')).default : null;
// Client: once the chunk has loaded (preloadRoute runs before the curtain lifts) the page renders synchronously, so the
// engine's page init never runs on an empty Suspense fallback (that left the first case visit with 0 ScrollTriggers).
let ProjectLoaded: ComponentType | null = null;
const ProjectLazy = lazy(() => import('./Project').then((m) => { ProjectLoaded = m.default; return m; }));
const ProjectRoute: ComponentType = () => createElement(ProjectLoaded ?? ProjectLazy);
export const Project: ComponentType = import.meta.env.SSR && ProjectEager ? ProjectEager : ProjectRoute;

// Arcade follows the same pattern: SSR-eager for the prerendered picker, its own client chunk (games load on pick).
const ArcadeEager: ComponentType | null = import.meta.env.SSR ? (await import('./Arcade')).default : null;
let ArcadeLoaded: ComponentType | null = null;
const ArcadeLazy = lazy(() => import('./Arcade').then((m) => { ArcadeLoaded = m.default; return m; }));
const ArcadeRoute: ComponentType = () => createElement(ArcadeLoaded ?? ArcadeLazy);
export const Arcade: ComponentType = import.meta.env.SSR && ArcadeEager ? ArcadeEager : ArcadeRoute;

export interface AppRoute {
  path: string;
  Component: ComponentType;
}

const COMPONENTS: Record<(typeof ROUTE_PATTERNS)[number], ComponentType> = {
  '/': Home,
  '/projects': Work,
  '/projects/:slug': Project,
  '/arcade': Arcade,
  '*': NotFound,
};
/** The single route table. The language prefix is stripped before matching (see App), so one table serves every language. */
export const ROUTES: readonly AppRoute[] = ROUTE_PATTERNS.map((path) => ({ path, Component: COMPONENTS[path] }));

/** Starts loading what a link target needs (the page chunk and the language pack), so the curtain covers the fetch. */
export function preloadRoute(pathname: string): Promise<unknown> {
  const { locale, path } = splitPath(pathname);
  const jobs: Promise<unknown>[] = [loadPack(locale)];
  if (/^\/projects\/[^/]+\/?$/.test(path)) jobs.push(import('./Project').then((m) => { ProjectLoaded = m.default; }));
  if (/^\/arcade\/?$/.test(path)) jobs.push(import('./Arcade').then((m) => { ArcadeLoaded = m.default; }));
  return Promise.all(jobs);
}
