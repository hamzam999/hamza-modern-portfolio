import { describe, expect, it } from 'vitest';
import { en } from './i18n/en';
import { formatRange, linkLabel, yearRange } from './format';

const L = en.cards.link;

describe('formatRange', () => {
  it('turns dashes between numbers into "to"', () => {
    expect(formatRange('2025–2026')).toBe('2025 to 2026');
    expect(formatRange('30—50%')).toBe('30 to 50%');
    expect(formatRange('2023 – 2025')).toBe('2023 to 2025');
  });
  it('leaves other text alone', () => {
    expect(formatRange('Alpha, beta')).toBe('Alpha, beta');
  });
});

describe('yearRange', () => {
  it('single year spans one calendar year', () => {
    expect(yearRange({ year: '2024' })).toEqual({ start: 2024, end: 2025 });
  });
  it('a range spans mid-year to mid-year', () => {
    expect(yearRange({ year: '2025–2026' })).toEqual({ start: 2025.5, end: 2026.5 });
  });
  it('unknown year falls back to a one-year span', () => {
    expect(yearRange({ year: null })).toEqual({ start: 2026, end: 2027 });
  });
});

describe('linkLabel', () => {
  it('labels every link kind', () => {
    expect(linkLabel({ kind: 'live', url: 'https://example.com' }, L)).toBe('Live');
    expect(linkLabel({ kind: 'repo', url: 'https://github.com/a/b' }, L)).toBe('Repository');
    expect(linkLabel({ kind: 'private', reason: 'private-repo' }, L)).toBe('Private repository');
    expect(linkLabel({ kind: 'private', reason: 'client' }, L)).toBe('Private client work');
    expect(linkLabel({ kind: 'offline', reason: 'shut-down' }, L)).toBe('Shut down');
  });
});
