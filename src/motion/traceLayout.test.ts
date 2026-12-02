import { describe, expect, it } from 'vitest';
import { buildMap, focusIndexOf, layoutTrace } from './traceLayout';

const bars = [
  { t: 2024, d: 0.5 }, { t: 2024.5, d: 0.5 }, { t: 2025, d: 0.34 }, { t: 2025.34, d: 0.33 }, { t: 2025.67, d: 0.33 },
  { t: 2026, d: 0.25 }, { t: 2026.25, d: 0.25 }, { t: 2026.5, d: 0.25 }, { t: 2025.5, d: 1 },
];
const base = { t0: 2020, t1: 2026.9, W: 1360, rowH: 260, focusT: 2026.1, lens: 1, gap: 2, slit: 6 };

describe('layoutTrace', () => {
  it('keeps boundaries monotonic', () => {
    const { map } = buildMap(bars, base);
    let prev = -Infinity;
    for (let t = 2018; t < 2030; t += 0.01) {
      const x = map(t);
      expect(x).toBeGreaterThanOrEqual(prev);
      prev = x;
    }
  });
  it('sizes the focused bar within 1px of target at lens 1', () => {
    const out = layoutTrace(bars, base);
    const i = focusIndexOf(bars, base.focusT);
    const target = Math.min(base.rowH * 1.6, 0.45 * base.W);
    expect(Math.abs(out[i]!.w - target)).toBeLessThan(1);
  });
  it('never goes below the slit', () => {
    for (const lens of [0, 0.35, 1]) {
      for (const w of layoutTrace(bars, { ...base, lens }).map((p) => p.w)) expect(w).toBeGreaterThanOrEqual(6);
    }
  });
  it('lens 0 returns the unwarped layout', () => {
    const out = layoutTrace(bars, { ...base, lens: 0 });
    out.forEach((p, i) => {
      const b = bars[i]!;
      expect(p.x).toBeCloseTo(((b.t - base.t0) / (base.t1 - base.t0)) * base.W, 6);
    });
  });
  it('keeps the focus point fixed and the total inside the plot', () => {
    const { map } = buildMap(bars, base);
    expect(map(base.t0)).toBeCloseTo(0, 6);
    expect(map(base.t1)).toBeCloseTo(base.W, 6);
  });
});
