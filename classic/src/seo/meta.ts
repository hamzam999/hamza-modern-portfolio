import '@/content/i18n/en.register'; // English route strings must exist when the server (or a script) asks for meta
import manifest from '@/content/media-manifest.json';
import { PROJECTS } from '@/content/projects';
import { LOCALES, fmt, localePath, splitPath, type Locale } from '@/i18n/locales';
import { localizeProject } from '@/i18n/localize';
import { packOr } from '@/i18n/packs';
import type { MediaManifest } from '@/types/content';
import { SITE_NAME, SITE_URL } from './site';
import { BASE } from '../i18n/locales';

export interface Alternate { locale: Locale | 'x-default'; href: string }

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string | null;
  robots: 'index, follow' | 'noindex';
  locale: Locale;
  ogLocale: string;
  /** Open Graph block; null on the 404 page. Image URL is absolute. */
  og: { type: 'profile' | 'website' | 'article'; image: string; imageAlt: string } | null;
  /** hreflang alternates for every language plus x-default (English); empty on the 404 page. */
  alternates: Alternate[];
}

const media = manifest as MediaManifest;
/** Projects with a captured hero use a 1200x630 crop of it as og:image (`.jpg`); the others get a generated card (`.png`). */
const ogFile = (slug: string) => ((media[slug]?.hero?.widths.length ?? 0) > 0 ? `${slug}.jpg` : `${slug}.png`);

/** English-route paths of every page of the site. */
export const englishRoutes = (): string[] => ['/', '/projects', ...PROJECTS.map((p) => `/projects/${p.slug}`), '/arcade', '/interview-framework', '/404'];

/** Every prerendered route in every language: the English routes, then the same under `/ar`, `/de`, `/es`, `/fr`. */
export function getAllRoutes(): string[] {
  return LOCALES.flatMap((l) => englishRoutes().map((r) => (r === '/404' && l === 'en' ? r : localePath(l, r))));
}

/** Absolute URL of an English-route path in a language: `/projects` in German is `https://erhamza.tech/de/projects`; English home keeps its trailing slash. */
export const absoluteUrl = (locale: Locale, path: string): string => (locale === 'en' && path === '/' ? `${SITE_URL}/` : SITE_URL + localePath(locale, path));

/** hreflang set for an English-route path: one entry per language and x-default pointing to English. */
export function getAlternates(path: string): Alternate[] {
  return [
    ...LOCALES.map((l): Alternate => ({ locale: l, href: absoluteUrl(l, path) })),
    { locale: 'x-default', href: absoluteUrl('en', path) },
  ];
}

export function getRouteMeta(pathname: string): RouteMeta {
  const { locale, path: raw } = splitPath(pathname);
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;
  const { t, d } = packOr(locale);
  const m = t.meta;
  const base = { locale, ogLocale: m.ogLocale };
  const n = PROJECTS.length;
  const stat = (title: string, description: string, file: string, alt: string): RouteMeta => ({
    ...base, title, description, robots: 'index, follow', canonical: absoluteUrl(locale, path), alternates: getAlternates(path),
    og: { type: 'website', image: `${SITE_URL}${BASE}/og/${file}.png`, imageAlt: alt },
  });
  if (path === '/') return stat(m.homeTitle, m.homeDescription, 'default', m.ogAltDefault);
  if (path === '/projects') return stat(fmt(m.projectsTitle, { n }), fmt(m.projectsDescription, { n }), 'projects', m.ogAltProjects);
  if (path === '/arcade') return stat(m.arcadeTitle, m.arcadeDescription, 'arcade', m.ogAltArcade);
  if (path === '/interview-framework') return stat(m.interviewTitle, m.interviewDescription, 'interview', m.ogAltInterview);
  const slug = path.startsWith('/projects/') ? path.slice('/projects/'.length) : null;
  const found = slug ? PROJECTS.find((p) => p.slug === slug) : undefined;
  if (found) {
    const project = localizeProject(found, d, t);
    return {
      ...base, title: project.seo.title, description: project.seo.description, robots: 'index, follow', canonical: absoluteUrl(locale, path),
      alternates: getAlternates(path),
      og: { type: 'article', image: `${SITE_URL}${BASE}/og/projects/${ogFile(found.slug)}`, imageAlt: project.media.alt },
    };
  }
  return { ...base, title: m.notFoundTitle, description: '', robots: 'noindex', canonical: null, og: null, alternates: [] };
}

export { SITE_NAME };
