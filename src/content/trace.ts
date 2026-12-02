// Pure data for the home trace (DESIGN 8.2). SSR safe: no browser APIs, no GSAP.
import { CONTENT_UPDATED } from '@/seo/dates';
import { CARDS, FEATURED, type Card } from './cards';
import { EARLIER_WORK } from './projects';

/** Decimal year of an ISO date (YYYY-MM-DD), stable across server and client. */
export function decimalYear(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return y + (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / (365 * 86400000);
}

export const NOW = decimalYear(CONTENT_UPDATED);
export const REST_DOMAIN = [2020, NOW + 2.0] as const; // room after "now" for the slices that are pushed apart to stay 24 px wide
export const ZOOM_DOMAIN = [2024, NOW + 0.5] as const;

export type Domain = readonly [number, number];
const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
/** Position of `t` on a domain, 0 to 1 (may fall outside for bars before the domain). */
export const fraction = (t: number, t0: number, t1: number) => r5((t - t0) / (t1 - t0));
/** Width of a span of `d` years on a domain. */
export const spanFraction = (d: number, t0: number, t1: number) => r5(d / (t1 - t0));

export interface RoleLane {
  id: 'founder' | 'thl' | 'ith' | 'freelance';
  label: string;
  start: number;
  end: number;
  /** Short range in years, set in mono. */
  years: string;
}
export const ROLES: readonly RoleLane[] = [
  { id: 'founder', label: 'Founder, D2C store', start: 2020, end: 2022.04, years: '2020 to 2022' },
  { id: 'thl', label: 'House of THL', start: 2022.17, end: 2023.04, years: '2022 to 2023' },
  { id: 'ith', label: 'ITH Technologies', start: 2023.09, end: 2025.95, years: '2023 to 2025' },
  { id: 'freelance', label: 'Freelance', start: 2026, end: NOW, years: '2026 to now' },
];

export interface TraceBar {
  card: Card;
  /** DOM order: FEATURED first, then PROJECTS order. */
  index: number;
  /** 0 to 5 for the six featured chapters, otherwise -1. */
  chapter: number;
  /** Start and duration in decimal years. */
  t: number;
  d: number;
  /** 0 = main row, 1 = second sub-row (GeSIM). */
  sub: 0 | 1;
  /** Chronological rank, used by the waterfall layout (`order`). */
  chrono: number;
  x0r: number;
  w0r: number;
  x0z: number;
  w0z: number;
}

const featuredIndex = (slug: string) => (FEATURED as readonly string[]).indexOf(slug);

export function traceBars(): TraceBar[] {
  const ordered = [
    ...FEATURED.map((s) => CARDS.find((c) => c.slug === s)).filter((c): c is Card => Boolean(c)),
    ...CARDS.filter((c) => featuredIndex(c.slug) < 0),
  ];
  // A range that is not exactly one calendar year (GeSIM, 2025-07 to 2026-06) goes to the second sub-row.
  const spanning = (c: Card) => c.range.end - c.range.start > 1 || c.range.start % 1 !== 0;
  const perYear = new Map<number, number>();
  for (const c of ordered) if (!spanning(c)) perYear.set(Math.floor(c.range.start), (perYear.get(Math.floor(c.range.start)) ?? 0) + 1);
  const seen = new Map<number, number>();
  const bars = ordered.map((card, index) => {
    let t = card.range.start;
    let d = card.range.end - card.range.start;
    let sub: 0 | 1 = 0;
    if (spanning(card)) {
      sub = 1;
    } else {
      const y = Math.floor(card.range.start);
      const i = seen.get(y) ?? 0;
      const n = perYear.get(y) ?? 1;
      seen.set(y, i + 1);
      t = y + i / n;
      d = 1 / n;
    }
    const [r0, r1] = REST_DOMAIN;
    const [z0, z1] = ZOOM_DOMAIN;
    return {
      card, index, chapter: featuredIndex(card.slug), t: r5(t), d: r5(d), sub, chrono: 0,
      x0r: fraction(t, r0, r1), w0r: spanFraction(d, r0, r1),
      x0z: fraction(t, z0, z1), w0z: spanFraction(d, z0, z1),
    };
  });
  [...bars].sort((a, b) => a.t - b.t || a.index - b.index).forEach((b, i) => { b.chrono = i; });
  return bars;
}

export type AnnotationPart = { text: string; num?: boolean; budget?: boolean };
export interface Annotation {
  id: string;
  kind: 'lane' | 'flag';
  /** Project slug for flags and the CRM label; chapter flags show when that bar is focused. */
  slug?: string;
  /** Start of the leader line, decimal year. */
  t: number;
  parts: readonly AnnotationPart[];
}
// Sourced metrics only (DESIGN 8.2).
export const ANNOTATIONS: readonly Annotation[] = [
  { id: 'thl-traffic', kind: 'lane', t: 2022.7, parts: [{ text: '+30%', num: true }, { text: ' organic traffic' }] },
  { id: 'crm-load', kind: 'lane', slug: 'unified-trading-crm', t: 2025, parts: [{ text: '35%', num: true }, { text: ' shorter load times on the CRM' }] },
  { id: 'newcomer', kind: 'lane', t: 2025.9, parts: [{ text: 'Promising Newcomer' }] },
  {
    id: 'navig-frame', kind: 'flag', slug: 'navig', t: 2026,
    parts: [{ text: '25,000+', num: true }, { text: ' particles at ' }, { text: '144 FPS', num: true }, { text: ' = ' }, { text: '6.94 ms', num: true, budget: true }, { text: ' per frame' }],
  },
  { id: 'codeslytic-tests', kind: 'flag', slug: 'codeslytic-budget', t: 2026, parts: [{ text: '1,500+', num: true }, { text: ' unit and integration tests' }] },
];

export interface SmallBuild { name: string; t: number }
/** The smaller builds as ticks at their year, spread within the year. */
export const SMALL_BUILDS: readonly SmallBuild[] = (() => {
  const years = EARLIER_WORK.map((w) => Number(w.year));
  return EARLIER_WORK.map((w, i) => {
    const y = Number(w.year);
    const n = years.filter((v) => v === y).length;
    const k = years.slice(0, i).filter((v) => v === y).length;
    return { name: w.name, t: r5(y + (k + 0.5) / n) };
  });
})();

export const RULER_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;

export function pos(t: number, d: number) {
  const [r0, r1] = REST_DOMAIN;
  const [z0, z1] = ZOOM_DOMAIN;
  return { x0r: fraction(t, r0, r1), w0r: spanFraction(d, r0, r1), x0z: fraction(t, z0, z1), w0z: spanFraction(d, z0, z1) };
}
