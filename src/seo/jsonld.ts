import { EXPERIENCES } from '@/content/experience';
import manifest from '@/content/media-manifest.json';
import { PROJECTS } from '@/content/projects';
import { SKILL_BRANCHES } from '@/content/skills';
import type { MediaManifest } from '@/types/content';
import { localePath, splitPath, type Locale } from '@/i18n/locales';
import { localizeProfile, localizeProject } from '@/i18n/localize';
import { packOr } from '@/i18n/packs';
import { CONTENT_UPDATED, PROJECTS_UPDATED } from './dates';
import { absoluteUrl, getRouteMeta } from './meta';
import { SITE_NAME, SITE_URL } from './site';

type Json = Record<string, unknown>;
type Project = (typeof PROJECTS)[number];

const media = manifest as MediaManifest;
const ID = { person: `${SITE_URL}/#person`, website: `${SITE_URL}/#website`, logo: `${SITE_URL}/#logo` };

/** The logo: the Urdu letter hamza on a green ticket (public/icon-512.png, built by `npm run favicons` from public/favicon.svg). */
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
  return { url: SITE_URL + path, path };
}

/** Poster frames of the screen recordings (desktop first), as absolute URLs: the images search engines see for the page layouts. */
export function fullPageImages(slug: string): { url: string; path: string; device: 'desktop' | 'mobile' }[] {
  const preview = media[slug]?.preview;
  if (!preview) return [];
  return (['desktop', 'mobile'] as const).flatMap((device) => {
    const take = preview[device];
    if (!take) return [];
    const path = `/projects/${slug}/${take.poster.webp}`;
    return [{ url: SITE_URL + path, path, device }];
  });
}

const graph = (nodes: Json[]): Json => ({ '@context': 'https://schema.org', '@graph': nodes });
const personStub = (locale: Locale): Json => ({ '@type': 'Person', '@id': ID.person, name: SITE_NAME, url: absoluteUrl(locale, '/') });
const websiteNode = (locale: Locale): Json => ({
  '@type': 'WebSite',
  '@id': ID.website,
  url: absoluteUrl(locale, '/'),
  name: SITE_NAME,
  inLanguage: locale,
  publisher: { '@id': ID.person },
  image: { '@id': ID.logo },
});
const crumbs = (locale: Locale, items: Array<[string, string]>): Json => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(locale, path) })),
});

function knowsAbout(): string[] {
  // Tool names stay in English in every language.
  return [...new Set(SKILL_BRANCHES.flatMap((b) => b.nodes.map((n) => n.name.replace(/ \(.*\)$/, ''))))];
}

function home(locale: Locale): Json {
  const { t, d } = packOr(locale);
  const PROFILE = localizeProfile(d);
  const current = EXPERIENCES.find((e) => e.end === null);
  const currentRole = d && current ? d.experience[current.id as keyof typeof d.experience].role : current?.role;
  const person: Json = {
    '@type': 'Person',
    '@id': ID.person,
    name: PROFILE.name,
    url: absoluteUrl(locale, '/'),
    inLanguage: locale,
    image: `${SITE_URL}/og/default.png`,
    jobTitle: PROFILE.title,
    description: PROFILE.summary[0],
    email: `mailto:${PROFILE.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Kanpur', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: PROFILE.education.school,
      address: { '@type': 'PostalAddress', addressLocality: PROFILE.education.city, addressCountry: 'IN' },
    },
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'degree',
      name: PROFILE.education.degree,
      dateCreated: String(PROFILE.education.year),
    },
    award: 'Promising Newcomer, ITH Technologies',
    hasOccupation: {
      '@type': 'Occupation',
      name: currentRole ?? PROFILE.currentRole,
      occupationLocation: { '@type': 'Country', name: 'India' },
      skills: 'React, Next.js, TypeScript, Shopify, ERPNext/Frappe, Web3, Three.js',
    },
    knowsAbout: knowsAbout(),
    sameAs: [PROFILE.links.linkedin, PROFILE.links.github],
  };
  return graph([
    person,
    websiteNode(locale),
    logoNode(t.meta.logoCaption),
    {
      '@type': 'ProfilePage',
      '@id': `${SITE_URL}/#profile`,
      url: absoluteUrl(locale, '/'),
      inLanguage: locale,
      name: t.meta.profileName,
      isPartOf: { '@id': ID.website },
      mainEntity: { '@id': ID.person },
      dateModified: CONTENT_UPDATED,
    },
  ]);
}

const workId = (slug: string) => `${SITE_URL}/projects/${slug}#work`;

function projectNode(p: Project, locale: Locale): Json {
  const hero = heroImage(p.slug);
  const node: Json = {
    '@type': p.seo.schemaType,
    '@id': workId(p.slug),
    name: p.title,
    url: absoluteUrl(locale, `/projects/${p.slug}`),
    inLanguage: locale,
    description: p.synopsis,
    keywords: p.stack.join(', '),
    creator: { '@id': ID.person },
    isPartOf: { '@id': ID.website },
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

function project(slug: string, locale: Locale): Json | null {
  const base = PROJECTS.find((x) => x.slug === slug);
  if (!base) return null;
  const { t, d } = packOr(locale);
  const p = localizeProject(base, d);
  return graph([
    projectNode(p, locale),
    crumbs(locale, [[t.meta.crumbHome, '/'], [t.meta.crumbWork, '/projects'], [p.title, `/projects/${p.slug}`]]),
    websiteNode(locale),
    logoNode(t.meta.logoCaption),
    personStub(locale),
  ]);
}

function projectsIndex(locale: Locale): Json {
  const m = getRouteMeta(localePath(locale, '/projects'));
  const { t, d } = packOr(locale);
  return graph([
    {
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/projects#page`,
      url: absoluteUrl(locale, '/projects'),
      inLanguage: locale,
      name: m.title,
      description: m.description,
      isPartOf: { '@id': ID.website },
      dateModified: PROJECTS_UPDATED,
      hasPart: PROJECTS.map((p) => ({ '@id': workId(p.slug) })),
    },
    ...PROJECTS.map((p) => projectNode(localizeProject(p, d), locale)),
    crumbs(locale, [[t.meta.crumbHome, '/'], [t.meta.crumbWork, '/projects']]),
    websiteNode(locale),
    logoNode(t.meta.logoCaption),
    personStub(locale),
  ]);
}

/** A plain page (the arcade): WebPage plus breadcrumb, tied to the site and the person. */
function plainPage(path: string, locale: Locale, crumbName: string): Json {
  const m = getRouteMeta(localePath(locale, path));
  const { t } = packOr(locale);
  return graph([
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}${path}#page`,
      url: absoluteUrl(locale, path),
      name: m.title,
      description: m.description,
      inLanguage: locale,
      isPartOf: { '@id': ID.website },
      author: { '@id': ID.person },
      dateModified: CONTENT_UPDATED,
    },
    crumbs(locale, [[t.meta.crumbHome, '/'], [crumbName, path]]),
    websiteNode(locale),
    logoNode(t.meta.logoCaption),
    personStub(locale),
  ]);
}

/** JSON-LD document for a route (any language), or null when the route is not indexable (404). */
export function getJsonLd(route: string): Json | null {
  const { locale, path: raw } = splitPath(route);
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;
  if (path === '/') return home(locale);
  if (path === '/projects') return projectsIndex(locale);
  if (path === '/arcade') return plainPage('/arcade', locale, packOr(locale).t.meta.crumbArcade);
  if (path.startsWith('/projects/')) return project(path.slice('/projects/'.length), locale);
  return null;
}
