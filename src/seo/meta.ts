import { HOME_META } from '@/content/site';
import manifest from '@/content/media-manifest.json';
import { PROJECTS } from '@/content/projects';
import type { MediaManifest } from '@/types/content';
import { SITE_NAME, SITE_URL } from './site';

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string | null;
  robots: 'index, follow' | 'noindex';
  /** Open Graph block; null on the 404 page. Image URL is absolute. */
  og: { type: 'profile' | 'website' | 'article'; image: string; imageAlt: string } | null;
}

const media = manifest as MediaManifest;
/** Projects with a captured hero use a 1200x630 crop of it as og:image (`.jpg`); the others get a generated card (`.png`). */
const ogFile = (slug: string) => ((media[slug]?.hero?.widths.length ?? 0) > 0 ? `${slug}.jpg` : `${slug}.png`);

const OG_ALT = {
  default: 'Mohammad Hamza, senior frontend engineer: portfolio card',
  projects: 'Work by Mohammad Hamza: Shopify, Web3, 3D and full-stack projects',
  arcade: 'Arcade: four small browser games, Pong, Brick Breaker, Snake and Dodge',
} as const;

const STATIC: Record<string, Omit<RouteMeta, 'canonical' | 'og'> & { path: string | null; og: { type: 'profile' | 'website'; file: string; alt: string } | null }> = {
  '/': {
    path: '/',
    // og/default.png is a 1200x630 capture of the real hero (npm run og:hero), not a generated card.
    og: { type: 'website', file: 'default', alt: OG_ALT.default },
    title: HOME_META.title,
    description: HOME_META.description,
    robots: 'index, follow',
  },
  '/projects': {
    path: '/projects',
    og: { type: 'website', file: 'projects', alt: OG_ALT.projects },
    title: `Work: ${PROJECTS.length} projects by Mohammad Hamza`,
    description:
      `${PROJECTS.length} projects by Mohammad Hamza: Shopify checkouts and storefronts, Web3 dashboards and wallets, Three.js sites, Next.js and ERPNext products, WordPress builds.`,
    robots: 'index, follow',
  },
  '/arcade': {
    path: '/arcade',
    og: { type: 'website', file: 'arcade', alt: OG_ALT.arcade },
    title: 'Arcade: four small games | Mohammad Hamza',
    description: 'Take a break with four small browser games: Pong, Brick Breaker, Snake and Dodge. Keyboard, mouse and touch controls. Scores stay in your browser.',
    robots: 'index, follow',
  },
  '/404': { path: null, og: null, title: 'Page not found | Mohammad Hamza', description: '', robots: 'noindex' },
};

/** Every prerendered route: `/`, `/projects`, `/arcade`, one page per project, `/404`. */
export function getAllRoutes(): string[] {
  return ['/', '/projects', '/arcade', ...PROJECTS.map((p) => `/projects/${p.slug}`), '/404'];
}

export function getRouteMeta(pathname: string): RouteMeta {
  const clean = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  const hit = STATIC[clean];
  if (hit) {
    return {
      title: hit.title,
      description: hit.description,
      robots: hit.robots,
      canonical: hit.path === null ? null : SITE_URL + hit.path,
      og: hit.og && { type: hit.og.type, image: `${SITE_URL}/og/${hit.og.file}.png`, imageAlt: hit.og.alt },
    };
  }
  const slug = clean.startsWith('/projects/') ? clean.slice('/projects/'.length) : null;
  const project = slug ? PROJECTS.find((p) => p.slug === slug) : undefined;
  if (project) {
    return {
      title: project.seo.title, description: project.seo.description, robots: 'index, follow', canonical: `${SITE_URL}/projects/${project.slug}`,
      og: { type: 'article', image: `${SITE_URL}/og/projects/${ogFile(project.slug)}`, imageAlt: project.media.alt },
    };
  }
  return { title: 'Page not found | Mohammad Hamza', description: '', robots: 'noindex', canonical: null, og: null };
}

export { SITE_NAME };
