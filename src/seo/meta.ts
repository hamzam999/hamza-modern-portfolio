import '@/content/i18n/en.register'; // the English page titles and descriptions
import manifest from '@/content/media-manifest.json';
import { PROJECTS } from '@/content/projects';
import { LOCALES, fmt, localePath, splitPath, type Locale } from '@/i18n/locales';
import { localizeProject } from '@/i18n/localize';
import { packOr } from '@/i18n/packs';
import { allPaths } from '@/routes/routeTable';
import type { MediaManifest } from '@/types/content';
import { SITE_NAME, SITE_URL } from './site';

export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', ar: 'ar_AR', de: 'de_DE', es: 'es_ES', fr: 'fr_FR' };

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

/**
 * Search results cut descriptions near 160 characters. A longer text loses its last sentence first, then its last clause
 * (cut at a comma, semicolon or colon), so it still ends in a full stop. Texts that already fit are returned untouched.
 */
export function fitDescription(text: string, max = 160): string {
  if (text.length <= max) return text;
  let out = text;
  while (out.length > max) {
    const sentences = out.match(/[^.!?。]+[.!?。]\s*/g);
    if (sentences && sentences.length > 1) {
      out = sentences.slice(0, -1).join('').trim();
      continue;
    }
    const cut = Math.max(out.lastIndexOf(', ', max - 1), out.lastIndexOf('; ', max - 1), out.lastIndexOf('، ', max - 1));
    if (cut < 60) { out = out.slice(0, out.lastIndexOf(' ', max - 2)).replace(/[,;:،]$/, '') + '.'; break; }
    out = out.slice(0, cut).replace(/[.,;:،]$/, '') + '.';
  }
  return out;
}

const media = manifest as MediaManifest;
/** Projects with a captured hero use a 1200x630 crop of it as og:image (`.jpg`); the others get a generated card (`.png`). */
const ogFile = (slug: string) => ((media[slug]?.hero?.widths.length ?? 0) > 0 ? `${slug}.jpg` : `${slug}.png`);

/** Every prerendered route in every language: `/`, `/projects`, `/arcade`, one page per project, `/404`, then the same under `/ar`, `/de`, `/es`, `/fr`. */
export function getAllRoutes(): string[] {
  return allPaths();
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

const OG_STATIC = { '/': 'default', '/projects': 'projects', '/arcade': 'arcade' } as const;

export function getRouteMeta(pathname: string): RouteMeta {
  const { locale, path: raw } = splitPath(pathname);
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;
  const { t, d } = packOr(locale);
  const ogLocale = OG_LOCALE[locale];
  const n = PROJECTS.length;
  const base = { locale, ogLocale };
  const stat = (title: string, description: string, file: string, alt: string, type: 'website'): RouteMeta => ({
    ...base, title, description, robots: 'index, follow', canonical: absoluteUrl(locale, path), alternates: getAlternates(path),
    og: { type, image: `${SITE_URL}/og/${file}.png`, imageAlt: alt },
  });
  if (path === '/') return stat(t.meta.homeTitle, t.meta.homeDescription, OG_STATIC['/'], t.meta.ogAltDefault, 'website');
  if (path === '/projects') return stat(fmt(t.meta.projectsTitle, { n }), fmt(t.meta.projectsDescription, { n }), OG_STATIC['/projects'], t.meta.ogAltProjects, 'website');
  if (path === '/arcade') return stat(t.meta.arcadeTitle, t.meta.arcadeDescription, OG_STATIC['/arcade'], t.meta.ogAltArcade, 'website');
  const slug = path.startsWith('/projects/') ? path.slice('/projects/'.length) : null;
  const found = slug ? PROJECTS.find((p) => p.slug === slug) : undefined;
  if (found) {
    const project = localizeProject(found, d);
    return {
      ...base, title: project.seo.title, description: fitDescription(project.seo.description), robots: 'index, follow', canonical: absoluteUrl(locale, path),
      alternates: getAlternates(path),
      og: { type: 'article', image: `${SITE_URL}/og/projects/${ogFile(found.slug)}`, imageAlt: project.media.alt },
    };
  }
  return { ...base, title: t.meta.notFoundTitle, description: '', robots: 'noindex', canonical: null, og: null, alternates: [] };
}

export { SITE_NAME };
