// Geometry for the experience roadmap: one SVG path through the node dots. The server renders an estimate (so the
// path exists without scripts); once mounted, layoutRoadmap() redraws it from the real dot positions in pixels.

export type Pt = { x: number; y: number };

/** Smooth S-bends: every segment leaves and enters a node vertically, so the line swings from one side to the other. */
export function roadPath(pts: readonly Pt[], narrow = false): string {
  if (pts.length === 0) return '';
  let d = `M ${r(pts[0]!.x)} ${r(pts[0]!.y)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (narrow) {
      // Phone rail: the dots are close together sideways, so the swerve is squeezed into the last stretch before each node.
      const bend = Math.min((b.y - a.y) * 0.6, 170);
      d += ` C ${r(a.x)} ${r(b.y - bend)} ${r(b.x)} ${r(b.y - bend * 0.45)} ${r(b.x)} ${r(b.y)}`;
    } else {
      const m = (a.y + b.y) / 2;
      d += ` C ${r(a.x)} ${r(m)} ${r(b.x)} ${r(m)} ${r(b.x)} ${r(b.y)}`;
    }
  }
  return d;
}
const r = (n: number) => Math.round(n * 10) / 10;

/** Server estimate on a 1000 unit wide canvas: dots at 43.5% and 56.5%, row heights guessed from the text length. */
export function estimateRoadmap(lengths: readonly number[]): { d: string; h: number } {
  const PULL = 100;
  const DOT_TOP = 34;
  let top = 0;
  const pts: Pt[] = lengths.map((chars, i) => {
    const p = { x: i % 2 === 0 ? 435 : 565, y: top + DOT_TOP };
    top += 240 + chars * 0.55 - PULL + 40;
    return p;
  });
  const h = top + PULL;
  return { d: roadPath(pts), h: Math.round(h) };
}

/** Dot centres relative to the roadmap box, in pixels. */
export function dotPoints(root: HTMLElement): Pt[] {
  const box = root.getBoundingClientRect();
  return [...root.querySelectorAll<HTMLElement>('.rm__dot')].map((el) => {
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top };
  });
}

/** Redraws the path from the real layout. Safe to call any time and as often as needed. */
export function layoutRoadmap(root: HTMLElement): Pt[] {
  const svg = root.querySelector<SVGSVGElement>('.rm__svg');
  const path = svg?.querySelector<SVGPathElement>('.rm__path');
  if (!svg || !path) return [];
  const box = root.getBoundingClientRect();
  const pts = dotPoints(root);
  svg.setAttribute('viewBox', `0 0 ${Math.round(box.width)} ${Math.round(box.height)}`);
  svg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
  path.removeAttribute('vector-effect');
  path.setAttribute('d', roadPath(pts, box.width < 700));
  root.dataset.ready = '1';
  return pts;
}

/** Share (0 to 1) of the path length at which each dot sits, found by sampling. */
export function nodeMarks(path: SVGPathElement, pts: readonly Pt[]): number[] {
  const total = path.getTotalLength();
  const N = 400;
  const samples = Array.from({ length: N + 1 }, (_, j) => path.getPointAtLength((j / N) * total));
  let from = 0;
  return pts.map((p) => {
    let best = from;
    let bd = Infinity;
    for (let j = from; j <= N; j += 1) {
      const s = samples[j]!;
      const dd = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (dd < bd) { bd = dd; best = j; }
    }
    from = best;
    return best / N;
  });
}
