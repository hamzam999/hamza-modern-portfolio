// The one list of route patterns. Components are attached in routes.ts; SEO, prerender, sitemap and tests read the paths from here.
// Every pattern exists once per language: English at `/x`, the others at `/<lang>/x`.
import { PROJECT_CORE as PROJECTS } from '@/content/projects.core';
import { LOCALES, localePath, type Locale } from '@/i18n/locales';

export const ROUTE_PATTERNS = ['/', '/projects', '/projects/:slug', '/arcade', '*'] as const;

/** Concrete English paths to prerender, without the 404 page: `/`, `/projects`, `/arcade`, one page per project. */
export function pagePaths(): string[] {
  return ['/', '/projects', '/arcade', ...PROJECTS.map((p) => `/projects/${p.slug}`)];
}

/** Every prerendered URL for the given languages (all by default). The 404 page of a language is `<prefix>/404`. */
export function allPaths(locales: readonly Locale[] = LOCALES): string[] {
  return locales.flatMap((l) => [...pagePaths(), '/404'].map((p) => localePath(l, p)));
}
