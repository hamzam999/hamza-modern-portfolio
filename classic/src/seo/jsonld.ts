import manifest from '@/content/media-manifest.json';
import { PROJECTS } from '@/content/projects';
import { splitPath, type Locale } from '@/i18n/locales';
import { localizeBranches, localizeExperiences, localizeProfile, localizeProject } from '@/i18n/localize';
import { packOr } from '@/i18n/packs';
import type { MediaManifest } from '@/types/content';
import { ARCADE_UPDATED, CONTENT_UPDATED, INTERVIEW_UPDATED, PROJECTS_UPDATED } from './dates';
import { absoluteUrl, getRouteMeta } from './meta';
import { SITE_NAME, SITE_URL } from './site';
import { withBase } from '../i18n/locales';

type Json = Record<string, unknown>;
type Project = (typeof PROJECTS)[number];

const media = manifest as MediaManifest;
const ID = { person: `${SITE_URL}/#person`, logo: `${SITE_URL}/#logo` };
const websiteId = (locale: Locale) => `${absoluteUrl(locale, '/')}#website`;

/** The logo: the Urdu letter hamza on a green ticket (public/icon-512.png, built by `npm run urdu`). */
const logoNode = (caption: string): Json => ({
  '@type': 'ImageObject',
  '@id': ID.logo,
  url: `${SITE_URL}/icon-512.png`,
  contentUrl: `${SITE_URL}/icon-512.png`,
  width: 512,
  height: 512,
  caption,
});

/** Largest hero width that was actually built, or null when the project has no screenshot yet. */
export function heroImage(slug: string): { url: string; path: string } | null {
  const hero = media[slug]?.hero;
  if (!hero || hero.widths.length === 0) return null;
  const path = `/projects/${slug}/hero-${Math.max(...hero.widths)}.webp`;
  return { url: SITE_URL + withBase(path), path };
}

/** Full-page layout images that exist for a project (desktop first), as absolute URLs. */
export function fullPageImages(slug: string): { url: string; path: string; device: 'desktop' | 'mobile' }[] {
  const full = media[slug]?.full;
  if (!full) return [];
  return (['desktop', 'mobile'] as const).flatMap((device) => {
    const img = full[device];
    if (!img) return [];
    const path = `/projects/${slug}/${img.file}`;
    return [{ url: SITE_URL + withBase(path), path, device }];
  });
}

const graph = (nodes: Json[]): Json => ({ '@context': 'https://schema.org', '@graph': nodes });

/** Everything a page's graph needs in one language: URLs, translated content and the labels. */
function ctx(locale: Locale) {
  const { t, d } = packOr(locale);
  const projects = PROJECTS.map((p) => localizeProject(p, d, t));
  return {
    locale, t, d, projects,
    name: t.name,
    home: absoluteUrl(locale, '/'),
    url: (path: string) => absoluteUrl(locale, path),
    profile: localizeProfile(d),
    experiences: localizeExperiences(d),
    branches: localizeBranches(d),
  };
}
type Ctx = ReturnType<typeof ctx>;

const personStub = (c: Ctx): Json => ({ '@type': 'Person', '@id': ID.person, name: c.name, url: c.home });
const websiteNode = (c: Ctx): Json => ({
  '@type': 'WebSite',
  '@id': websiteId(c.locale),
  url: c.home,
  name: c.name,
  inLanguage: c.locale,
  publisher: { '@id': ID.person },
  image: { '@id': ID.logo },
});
const crumbs = (c: Ctx, items: Array<[string, string]>): Json => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: c.url(path) })),
});
const common = (c: Ctx): Json[] => [websiteNode(c), logoNode(c.t.meta.logoCaption), personStub(c)];

function knowsAbout(c: Ctx): string[] {
  return [...new Set(c.branches.flatMap((b) => b.nodes.map((n) => n.name.replace(/ \(.*\)$/, ''))))];
}

function home(c: Ctx): Json {
  const { profile } = c;
  const current = c.experiences.find((e) => e.end === null);
  const person: Json = {
    '@type': 'Person',
    '@id': ID.person,
    name: c.name,
    url: c.home,
    image: `${SITE_URL}${withBase('/og/default.png')}`,
    jobTitle: profile.title,
    description: profile.summary[0],
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Kanpur', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: profile.education.school,
      address: { '@type': 'PostalAddress', addressLocality: profile.education.city, addressCountry: 'IN' },
    },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'degree',
      name: profile.education.degree,
      dateCreated: String(profile.education.year),
    },
    award: 'Promising Newcomer, ITH Technologies',
    hasOccupation: {
      '@type': 'Occupation',
      name: current?.role ?? profile.currentRole,
      occupationLocation: { '@type': 'Country', name: 'India' },
      skills: 'React, Next.js, TypeScript, Shopify, ERPNext/Frappe, Web3, Three.js',
    },
    knowsAbout: knowsAbout(c),
    sameAs: [profile.links.linkedin, profile.links.github],
  };
  return graph([
    person,
    websiteNode(c),
    logoNode(c.t.meta.logoCaption),
    {
      '@type': 'ProfilePage',
      '@id': `${c.home}#profile`,
      url: c.home,
      name: c.t.meta.profileName,
      inLanguage: c.locale,
      isPartOf: { '@id': websiteId(c.locale) },
      mainEntity: { '@id': ID.person },
      dateModified: CONTENT_UPDATED,
    },
  ]);
}

const workId = (c: Ctx, slug: string) => `${c.url(`/projects/${slug}`)}#work`;

function projectNode(c: Ctx, p: Project): Json {
  const hero = heroImage(p.slug);
  const node: Json = {
    '@type': p.seo.schemaType,
    '@id': workId(c, p.slug),
    name: p.title,
    url: c.url(`/projects/${p.slug}`),
    description: p.synopsis,
    inLanguage: c.locale,
    keywords: p.stack.join(', '),
    creator: { '@id': ID.person },
    isPartOf: { '@id': websiteId(c.locale) },
    dateModified: p.updated,
  };
  if ('applicationCategory' in p.seo) node.applicationCategory = p.seo.applicationCategory;
  if ('operatingSystem' in p.seo) node.operatingSystem = p.seo.operatingSystem;
  const layouts = fullPageImages(p.slug);
  if (hero) node.image = layouts.length ? [hero.url, ...layouts.map((l) => l.url)] : hero.url;
  if (layouts.length && p.seo.schemaType === 'SoftwareApplication') node.screenshot = layouts.map((l) => l.url);
  // Only a confirmed year becomes dateCreated; inferred and unknown years stay out of structured data.
  const status: string = p.yearStatus;
  const year: string | null = p.year;
  if (status === 'confirmed' && year) node.dateCreated = year;
  // No sameAs: client store and app URLs are not the same entity as this page; the page keeps its own url.
  return node;
}

function project(c: Ctx, slug: string): Json | null {
  const p = c.projects.find((x) => x.slug === slug) as Project | undefined;
  if (!p) return null;
  const m = c.t.meta;
  return graph([projectNode(c, p), crumbs(c, [[m.crumbHome, '/'], [m.crumbProjects, '/projects'], [p.title, `/projects/${p.slug}`]]), ...common(c)]);
}

function projectsIndex(c: Ctx): Json {
  const meta = getRouteMeta(c.url('/projects').replace(SITE_URL, '') || '/projects');
  const m = c.t.meta;
  return graph([
    {
      '@type': 'CollectionPage',
      '@id': `${c.url('/projects')}#page`,
      url: c.url('/projects'),
      name: meta.title,
      description: meta.description,
      inLanguage: c.locale,
      isPartOf: { '@id': websiteId(c.locale) },
      dateModified: PROJECTS_UPDATED,
      hasPart: PROJECTS.map((p) => ({ '@id': workId(c, p.slug) })),
    },
    ...(c.projects as Project[]).map((p) => projectNode(c, p)),
    crumbs(c, [[m.crumbHome, '/'], [m.crumbProjects, '/projects']]),
    ...common(c),
  ]);
}

function plainPage(c: Ctx, path: string, updated: string): Json {
  const meta = getRouteMeta(c.url(path).replace(SITE_URL, ''));
  return graph([
    {
      '@type': 'WebPage',
      '@id': `${c.url(path)}#page`,
      url: c.url(path),
      name: meta.title,
      description: meta.description,
      inLanguage: c.locale,
      isPartOf: { '@id': websiteId(c.locale) },
      dateModified: updated,
    },
    crumbs(c, [[c.t.meta.crumbHome, '/'], [meta.title.split(' | ')[0] ?? meta.title, path]]),
    ...common(c),
  ]);
}

/** JSON-LD document for a route (with or without a language prefix), or null when the route is not indexable (404). */
export function getJsonLd(route: string): Json | null {
  const { locale, path: raw } = splitPath(route);
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;
  const c = ctx(locale);
  if (path === '/') return home(c);
  if (path === '/projects') return projectsIndex(c);
  if (path === '/arcade') return plainPage(c, path, ARCADE_UPDATED);
  if (path === '/interview-framework') return plainPage(c, path, INTERVIEW_UPDATED);
  if (path.startsWith('/projects/')) return project(c, path.slice('/projects/'.length));
  return null;
}
