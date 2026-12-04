import { lazy, type ComponentType } from 'react';

/**
 * Lazy on the client (separate chunks). During prerender the server entry swaps in the real components with
 * `useEagerRoutes()` so the page text is in the static HTML (plan 9.6). The client never imports them statically, so the
 * routes and the language strings they register stay out of the main chunk.
 */
interface RouteSet { Arcade: ComponentType; InterviewFramework: ComponentType; ProjectPage: ComponentType }

export const routes: RouteSet = {
  Arcade: lazy(() => import('./Arcade')),
  InterviewFramework: lazy(() => import('./InterviewFramework')),
  ProjectPage: lazy(() => import('./ProjectPage')),
};

export function useEagerRoutes(eager: RouteSet): void {
  Object.assign(routes, eager);
}
