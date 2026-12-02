// Pure layout for the trace (DESIGN 10.3). Fisheye (Sarkar and Brown) on every time boundary.
// No DOM, no GSAP: unit tested in traceLayout.test.ts.
export type TraceInput = { t: number; d: number };
export type LayoutOptions = {
  t0: number;
  t1: number;
  /** Width of the plot in px. */
  W: number;
  /** Height of the main bar row in px (the open window is 16:10). */
  rowH: number;
  focusT: number;
  /** 0 = unwarped, 1 = the focused bar is a full 16:10 window. */
  lens: number;
  /** Gap subtracted from every width (2). */
  gap: number;
  /** Minimum width of a bar (6). */
  slit: number;
  /** Index of the focused bar; derived from focusT when omitted or when it does not contain focusT. */
  focus?: number;
};
export type Placed = { x: number; w: number };

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Index of the bar containing `t` (narrowest wins, so the GeSIM sub-row never steals the main row);
 *  nearest centre when none contains it. `preferSub` picks the widest instead (pointer in the sub-row). */
export function focusIndexOf(bars: TraceInput[], t: number, preferSub = false): number {
  let best = -1;
  let bestD = preferSub ? -Infinity : Infinity;
  bars.forEach((b, i) => {
    if (t >= b.t && t <= b.t + b.d && (preferSub ? b.d > bestD : b.d < bestD)) { best = i; bestD = b.d; }
  });
  if (best >= 0) return best;
  let near = 0;
  let nd = Infinity;
  bars.forEach((b, i) => {
    const dist = Math.abs(b.t + b.d / 2 - t);
    if (dist < nd) { nd = dist; near = i; }
  });
  return near;
}

const G = (v: number, D: number) => ((D + 1) * v) / (D * v + 1);

/** Time -> px with the fisheye around `f` px (linear domain mapping, then warp). */
export function warp(u: number, f: number, W: number, D: number): number {
  if (D === 0) return u;
  if (u >= f) return f + (W - f) * G((u - f) / (W - f), D);
  return f - f * G((f - u) / f, D);
}

export function buildMap(bars: TraceInput[], o: LayoutOptions) {
  const { t0, t1, W } = o;
  const lin = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const f = clamp(lin(o.focusT), 1, W - 1);
  let idx = o.focus ?? focusIndexOf(bars, o.focusT);
  const fb = bars[idx];
  if (fb && (o.focusT < fb.t || o.focusT > fb.t + fb.d)) idx = focusIndexOf(bars, o.focusT);
  const fo = bars[idx];
  let D = 0;
  if (o.lens > 0 && fo) {
    const target = o.lens * Math.min(o.rowH * 1.6, 0.45 * W);
    const width = (d: number) => warp(lin(fo.t + fo.d), f, W, d) - warp(lin(fo.t), f, W, d) - o.gap;
    if (width(0) < target) {
      let lo = 0;
      let hi = 80;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (width(mid) < target) lo = mid; else hi = mid;
      }
      D = (lo + hi) / 2;
    }
  }
  return { map: (t: number) => warp(lin(t), f, W, D), D, focusIndex: idx };
}

export function layoutTrace(bars: TraceInput[], o: LayoutOptions): Placed[] {
  const { map } = buildMap(bars, o);
  return bars.map((b) => {
    const x = map(b.t);
    return { x, w: Math.max(o.slit, map(b.t + b.d) - x - o.gap) };
  });
}
