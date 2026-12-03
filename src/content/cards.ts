// Slim projection of projects.ts for Home and Work: those routes never import projects.ts, so the full
// case-study text stays out of their chunks. Image URLs follow the media pipeline naming.
import manifest from './media-manifest.json';
import { CATEGORY_LABEL, type MediaManifest, type Project, type ProjectCategory } from '../types/content';
import { formatRange, linkLabel, yearRange } from './format';
import { PROJECTS } from './projects';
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

/** One fact per capture-less project, each taken from that project's own text in projects.ts (claims, highlights, one-liner). */
const KEY_FACTS: Record<string, string> = {
  'unified-trading-crm': '35% shorter load times',
  'dex-cex-multisig-wallet': 'Real-time DEX and CEX trading screens',
  'nft-marketplace': 'ERC-721 and ERC-1155 on Base',
  'erpnext-manufacturing': 'Weekly labour vouchers, in daily use',
  'agent-workflows': 'A person approves every output',
  bookease: 'Free slots, confirmation emails, CSV export',
};
/** Index metrics. Each repeats a number already printed in that project's own text in projects.ts. */
const METRICS: Record<string, { value: string; unit: string }> = {
  navig: { value: '144', unit: 'FPS' },
  'codeslytic-budget': { value: '1,500+', unit: 'tests' },
  'unified-trading-crm': { value: '35%', unit: 'shorter loads' },
  gesim: { value: '190+', unit: 'countries' },
  'berbanto-atelier': { value: '11', unit: 'new features' },
};
const captureNote = (l: (typeof PROJECTS)[number]['link']): string =>
  l.kind === 'offline' ? 'Shut down, no public capture' : l.kind === 'repo' ? 'No public capture' : 'Private work, no public capture';

const livePreview: Record<string, string | undefined> = Object.fromEntries((PROJECTS as readonly Project[]).map((p) => [p.slug, p.preview?.url]));

export const CARDS: readonly Card[] = PROJECTS.map((p) => ({
  slug: p.slug,
  title: p.title,
  cardTitle: p.cardTitle,
  year: formatRange(p.year ?? ''),
  range: yearRange(p),
  lane: p.lane,
  category: p.category,
  featured: p.featured,
  oneLiner: p.oneLiner,
  roleLine: p.roleLine,
  stackShort: p.stack.slice(0, 4),
  linkLabel: linkLabel(p.link),
  focal: p.media.focal,
  alt: p.media.alt,
  hasCapture: Boolean(media[p.slug]?.hero),
  keyFact: media[p.slug]?.hero ? '' : (KEY_FACTS[p.slug] ?? p.cardTitle),
  captureNote: media[p.slug]?.hero ? '' : captureNote(p.link),
  tier: p.tier,
  metric: METRICS[p.slug] ?? null,
  liveUrl: p.link.kind === 'live' ? p.link.url : null,
  frameUrl: isFramable(p.slug) ? (livePreview[p.slug] ?? null) : null,
}));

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
export const CATEGORY_GROUPS: readonly CategoryGroup[] = (Object.keys(CATEGORY_LABEL) as ProjectCategory[])
  .map((category, i) => {
    const cards = CARDS.filter((c) => c.category === category);
    return { category, label: CATEGORY_LABEL[category], tone: CATEGORY_TONE[category], cards, featured: cards.filter((c) => c.featured).length, i };
  })
  .filter((g) => g.cards.length > 0)
  .sort((a, b) => b.featured - a.featured || b.cards.length - a.cards.length || a.i - b.i)
  .map(({ i: _i, ...g }) => g);
