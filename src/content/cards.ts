// Slim projection of projects.ts for Home and Work: those routes never import projects.ts, so the full
// case-study text stays out of their chunks. Image URLs follow the media pipeline naming.
import manifest from './media-manifest.json';
import { CATEGORY_LABEL, type CoreProject, type MediaManifest, type ProjectCategory } from '../types/content';
import { formatRange, linkLabel, yearRange } from './format';
import type { DataText } from './i18n/data';
import { en, type Catalogue } from './i18n/en';
import { PROJECT_CORE as PROJECTS } from './projects.core';
import { isFramable } from './preview';

const media = manifest as unknown as MediaManifest;

export interface Card {
  slug: string;
  title: string;
  cardTitle: string;
  /** Display year, dash-free ('2025 to 2026'). */
  year: string;
  /** Decimal-year span for the time axis. */
  range: { start: number; end: number };
  lane: 'ith' | 'freelance';
  category: ProjectCategory;
  /** Marked as featured in projects.ts. */
  featured: boolean;
  oneLiner: string;
  roleLine: string;
  stackShort: string[];
  linkLabel: string;
  focal: { x: number; y: number };
  alt: string;
  hasCapture: boolean;
  /** Type-only cover for work with no public capture: one sourced fact, set large. Empty when there is a capture. */
  keyFact: string;
  /** Honest label for the cover: why there is no capture. */
  captureNote: string;
  tier: 'full' | 'compact';
  /** One sourced figure for the index meter (claims, highlights or product scope in projects.ts); null when the project has none. */
  metric: { value: string; unit: string } | null;
  /** Public site, for "Open live site" links; null when there is none. */
  liveUrl: string | null;
  /** The live site, only when its headers allow embedding (framable.json); otherwise null and the static capture shows. */
  frameUrl: string | null;
}

/** Index metrics: the numbers are the same in every language (each repeats a number printed in that project's own text), only the unit is translated. */
const METRICS: Record<string, string> = {
  navig: '144',
  'codeslytic-budget': '1,500+',
  'unified-trading-crm': '35%',
  gesim: '190+',
  'berbanto-atelier': '11',
};
const captureNote = (l: (typeof PROJECTS)[number]['link'], c: Catalogue['cards']): string =>
  l.kind === 'offline' ? c.noCaptureOffline : l.kind === 'repo' ? c.noCaptureRepo : c.noCapturePrivate;

const livePreview: Record<string, string | undefined> = Object.fromEntries((PROJECTS as readonly CoreProject[]).map((p) => [p.slug, p.preview?.url]));

/** Cards for a language. English passes `d = null`: the project data is the English text. */
export function makeCards(t: Pick<Catalogue, 'cards' | 'ui'>, d: DataText | null): readonly Card[] {
  const c = t.cards;
  return PROJECTS.map((p) => {
    const x = d?.projects[p.slug];
    const hasCapture = Boolean(media[p.slug]?.hero);
    const metric = METRICS[p.slug];
    return {
      slug: p.slug,
      title: p.title,
      cardTitle: p.cardTitle,
      year: formatRange(p.year ?? '', t.ui.number.to),
      range: yearRange(p),
      lane: p.lane,
      category: p.category,
      featured: p.featured,
      oneLiner: x?.oneLiner ?? p.oneLiner,
      roleLine: x?.roleLine ?? p.roleLine,
      stackShort: p.stack.slice(0, 4),
      linkLabel: linkLabel(p.link, c.link),
      focal: p.media.focal,
      alt: x?.alt ?? p.media.alt,
      hasCapture,
      keyFact: hasCapture ? '' : (c.keyFacts[p.slug] ?? p.cardTitle),
      captureNote: hasCapture ? '' : captureNote(p.link, c),
      tier: p.tier,
      metric: metric ? { value: metric, unit: c.metricUnits[p.slug] ?? '' } : null,
      liveUrl: p.link.kind === 'live' ? p.link.url : null,
      frameUrl: isFramable(p.slug) ? (livePreview[p.slug] ?? null) : null,
    };
  });
}

export const CARDS: readonly Card[] = makeCards(en, null);

export const FEATURED = ['navig', 'codeslytic-budget', 'lammles', 'studio-solyn', 'unified-trading-crm', 'gesim'] as const;
export const PROJECT_COUNT = PROJECTS.length;

/** Image URLs for a project: avif and webp at 640w, webp at 1280w. */
export const heroUrls = (slug: string) => ({
  avif640: `/projects/${slug}/hero-640.avif`,
  webp640: `/projects/${slug}/hero-640.webp`,
  webp1280: `/projects/${slug}/hero-1280.webp`,
});

/** One pastel per category, fixed so a category keeps its colour everywhere. */
export const CATEGORY_TONE: Record<ProjectCategory, 'blue' | 'butter' | 'lilac' | 'mint' | 'aqua' | 'peach'> = {
  interactive: 'blue',
  ecommerce: 'butter',
  web3: 'lilac',
  product: 'mint',
  ai: 'aqua',
  wordpress: 'peach',
};

export interface CategoryGroup {
  category: ProjectCategory;
  label: string;
  tone: (typeof CATEGORY_TONE)[ProjectCategory];
  /** Every project in the category (real count, derived from PROJECTS). */
  cards: readonly Card[];
  featured: number;
}

/** Categories ordered by their number of featured projects, then by total projects, then by label order. Empty ones are dropped. */
export function makeCategoryGroups(cards: readonly Card[], labels: Record<ProjectCategory, string>): readonly CategoryGroup[] {
  return (Object.keys(CATEGORY_LABEL) as ProjectCategory[])
    .map((category, i) => {
      const own = cards.filter((c) => c.category === category);
      return { category, label: labels[category], tone: CATEGORY_TONE[category], cards: own, featured: own.filter((c) => c.featured).length, i };
    })
    .filter((g) => g.cards.length > 0)
    .sort((a, b) => b.featured - a.featured || b.cards.length - a.cards.length || a.i - b.i)
    .map(({ i: _i, ...g }) => g);
}
export const CATEGORY_GROUPS: readonly CategoryGroup[] = makeCategoryGroups(CARDS, CATEGORY_LABEL);
