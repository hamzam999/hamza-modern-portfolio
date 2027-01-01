import { describe, expect, it } from 'vitest';
import { normalCdf, report, twoProportion } from './significance.mjs';

describe('significance', () => {
  it('normal CDF anchors', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 4);
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 4);
  });
  it('known case: 100/1000 vs 130/1000 gives z about 2.1, p about 0.035', () => {
    const r = twoProportion(1000, 100, 1000, 130);
    expect(r.z).toBeCloseTo(2.1, 1);
    expect(r.p).toBeGreaterThan(0.03);
    expect(r.p).toBeLessThan(0.04);
    expect(r.ci[0]).toBeGreaterThan(0);
  });
  it('equal rates: z 0, p 1', () => {
    const r = twoProportion(500, 50, 500, 50);
    expect(r.z).toBe(0);
    expect(r.p).toBeCloseTo(1, 6);
  });
  it('rejects bad input', () => {
    expect(() => twoProportion(0, 0, 10, 1)).toThrow();
    expect(() => twoProportion(10, 11, 10, 1)).toThrow();
  });
  it('prints a verdict', () => {
    expect(report(1000, 100, 1000, 130)).toContain('B is better');
    expect(report(1000, 100, 1000, 101)).toContain('No significant difference');
  });
});
