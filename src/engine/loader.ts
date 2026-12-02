// First-load sequence. Progress follows REAL work (fonts + critical images), eased by GSAP,
// with a floor so it reads as intentional and a ceiling so it never becomes a usability problem.
// Markup (#loader) lives in index.html; its look is authored per project.
// Full loader on the first visit of a session only (`html.first-visit`); later loads fade in 300 ms.
import { gsap } from 'gsap';
import { ease, prefersReducedMotion } from './env';

let format = (p: number) => String(Math.round(p)).padStart(3, '0');
/** Customize the counter text, e.g. a clock, a year, a frame count. p goes 0 → 100. */
export const setLoaderFormat = (fn: (p: number) => string) => { format = fn; };
let exit: ((root: HTMLElement) => gsap.core.Timeline) | null = null;
/** Replace the exit choreography (the loader → hero handoff). Return a timeline. */
export const setLoaderExit = (fn: (root: HTMLElement) => gsap.core.Timeline) => { exit = fn; };

// All three are seconds on the page clock (performance.now()), so a slow boot eats into them instead of adding to them.
const MIN = 0.55; // never faster than this: long enough to read as a designed moment
const MAX = 1.1; // progress is forced to 100 here, whatever is still loading
const HARD = 1.85; // wall-clock ceiling for the whole intro, exit included

function criticalAssets(): Promise<unknown>[] {
  const imgs = [...document.querySelectorAll<HTMLImageElement>('img[data-critical], [data-intro] img, [data-gl-instant] img')];
  return [document.fonts.ready, ...imgs.map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => {})))];
}

export async function runLoader(): Promise<void> {
  const root = document.getElementById('loader');
  if (!root) { // phones and repeat visits: index.html already removed it
    document.documentElement.classList.add('is-loaded');
    try { sessionStorage.setItem('loader:v1', '1'); } catch { /* storage blocked */ }
    return;
  }
  const full = document.documentElement.classList.contains('first-visit');
  if (prefersReducedMotion() || !full) {
    // Repeat visit, phone, reduced motion: no loader screen at all (CSS hides it); only wait briefly for the fonts.
    await Promise.race([document.fonts.ready, wait(0.25)]);
    return finish(root);
  }
  const count = root.querySelector<HTMLElement>('[data-loader-count]');
  const bar = root.querySelector<HTMLElement>('[data-loader-bar]');
  const tasks = criticalAssets();
  let done = 0;
  const shown = { v: 0 };
  const target = { v: 0 };
  tasks.forEach((t) => t.then(() => { done++; target.v = (done / tasks.length) * 100; }));
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() / 1000;
      const timeCap = Math.min(100, (elapsed / MIN) * 100); // never faster than MIN
      const goal = elapsed > MAX ? 100 : Math.min(target.v, timeCap);
      shown.v += (goal - shown.v) * 0.12;
      if (goal === 100 && shown.v > 99.5) shown.v = 100;
      if (count) count.textContent = format(shown.v);
      if (bar) gsap.set(bar, { scaleX: shown.v / 100 }); // GSAP owns the transform (no CSS transform)
      if (shown.v === 100) { gsap.ticker.remove(tick); resolve(); }
    };
    gsap.ticker.add(tick);
  });

  // Exit. Author per project with setLoaderExit(): it is the first handoff every visitor sees.
  const left = () => Math.max(0, HARD * 1000 - performance.now());
  if (exit) {
    const tl = exit(root);
    await Promise.race([tl, wait(left() / 1000)]);
    tl.progress(1); // past the ceiling: jump to the end state
    return finish(root);
  }
  const outs = root.querySelectorAll('[data-loader-out]');
  const tl = gsap.timeline();
  if (outs.length) tl.to(outs, { yPercent: -110, duration: 0.4, ease: ease.inOut, stagger: 0.05 });
  await Promise.race([tl.to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: ease.inOut }, outs.length ? '-=0.2' : 0), wait(left() / 1000)]);
  finish(root);
}

// Hide rather than remove: the loader node stays in the document (React never owns it).
function finish(root: HTMLElement) {
  root.hidden = true;
  document.documentElement.classList.add('is-loaded');
  try { sessionStorage.setItem('loader:v1', '1'); } catch { /* storage blocked */ }
}

const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
