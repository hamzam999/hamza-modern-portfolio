/**
 * Scattered starting poses for the hero letters. Generated from a fixed seed, so the server HTML, the client render and every rerun agree.
 * x and y are fractions of 35vw and 30vh (-1 to 1), r is degrees, s a scale, b a blur in px, d the delay in seconds of this letter's flight.
 */
export interface LetterPose { x: number; y: number; r: number; s: number; b: number; d: number }

/** Seconds between two consecutive letters taking off. */
export const LETTER_STAGGER = 0.025;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number, p = 1000) => Math.round(n * p) / p;

export function letterPoses(count: number, seed = 20261203): LetterPose[] {
  const rnd = mulberry32(seed);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = order[i] ?? 0;
    order[i] = order[j] ?? 0;
    order[j] = t;
  }
  return Array.from({ length: count }, (_, i) => ({
    x: round(rnd() * 2 - 1),
    y: round(rnd() * 2 - 1),
    r: round((rnd() * 2 - 1) * 60, 10),
    s: round(0.5 + rnd() * 1.3),
    b: round(rnd() * 6, 10),
    d: round((order[i] ?? 0) * LETTER_STAGGER),
  }));
}
