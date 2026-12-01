import type { ProjectLink } from '../types/content';

/** Replaces en and em dashes between numbers with " to " ('2025–2026' -> '2025 to 2026', '30–50%' -> '30 to 50%'). */
export function formatRange(s: string): string {
  return s.replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2');
}

/** Visible label for a project link kind. */
export function linkLabel(link: ProjectLink): string {
  switch (link.kind) {
    case 'live':
      return 'Live';
    case 'repo':
      return 'Repository';
    case 'private':
      return link.reason === 'private-repo' ? 'Private repository' : 'Private client work';
    case 'offline':
      return 'Shut down';
  }
}

/**
 * Decimal-year span of a project for the time axis. A single year `y` is [y, y + 1);
 * a range 'a–b' (GeSIM) is [a + 0.5, b + 0.5].
 */
export function yearRange(p: { year: string | null }): { start: number; end: number } {
  const years = (p.year ?? '').match(/\d{4}/g)?.map(Number) ?? [];
  const first = years[0];
  const last = years[years.length - 1];
  if (first === undefined || last === undefined) return { start: 2026, end: 2027 };
  if (years.length > 1) return { start: first + 0.5, end: last + 0.5 };
  return { start: first, end: first + 1 };
}
