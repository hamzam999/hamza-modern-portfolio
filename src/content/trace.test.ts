import { describe, expect, it } from 'vitest';
import { FEATURED } from './cards';
import { PROJECTS } from './projects';
import { REST_DOMAIN, ROLES, SMALL_BUILDS, ZOOM_DOMAIN, decimalYear, traceBars } from './trace';

describe('trace data', () => {
  const bars = traceBars();

  it('has one bar per project, featured first', () => {
    expect(bars).toHaveLength(18);
    expect(bars).toHaveLength(PROJECTS.length);
    expect(bars.slice(0, FEATURED.length).map((b) => b.card.slug)).toEqual([...FEATURED]);
    expect(new Set(bars.map((b) => b.chrono)).size).toBe(18);
  });

  it('keeps every bar inside the rest and zoom domains', () => {
    const [r0, r1] = REST_DOMAIN;
    for (const b of bars) {
      expect(b.t, b.card.slug).toBeGreaterThanOrEqual(r0);
      expect(b.t + b.d, b.card.slug).toBeLessThanOrEqual(r1);
      expect(b.x0r, b.card.slug).toBeGreaterThanOrEqual(0);
      expect(b.x0r + b.w0r, b.card.slug).toBeLessThanOrEqual(1.0001);
    }
    expect(ZOOM_DOMAIN[0]).toBeGreaterThan(r0);
    expect(ZOOM_DOMAIN[1]).toBeLessThanOrEqual(r1); // the rest domain keeps room after "now"
  });

  it('puts GeSIM on the second sub-row with its range', () => {
    const g = bars.find((b) => b.card.slug === 'gesim')!;
    expect(g.sub).toBe(1);
    expect(g.card.year).toBe('2025 to 2026');
    expect(g.t).toBe(2025.5);
    expect(g.d).toBe(1);
  });

  it('role lanes are ordered and non-overlapping', () => {
    for (let i = 1; i < ROLES.length; i += 1) expect(ROLES[i]!.start).toBeGreaterThanOrEqual(ROLES[i - 1]!.end);
    for (const r of ROLES) expect(r.years).not.toMatch(/[–—]/);
  });

  it('small builds sit inside the domain', () => {
    for (const s of SMALL_BUILDS) {
      expect(s.t).toBeGreaterThanOrEqual(REST_DOMAIN[0]);
      expect(s.t).toBeLessThanOrEqual(REST_DOMAIN[1]);
    }
  });

  it('decimalYear is stable', () => {
    expect(decimalYear('2026-01-01')).toBe(2026);
    expect(decimalYear('2026-07-02')).toBeCloseTo(2026.5, 1);
  });
});
