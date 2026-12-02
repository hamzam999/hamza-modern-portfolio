// Waterfall loader (DESIGN 11.1): the loader is this page's own network waterfall. Rows come from a
// PerformanceObserver, the counter is real elapsed time, and the exit hands the axis line to the trace ruler.
import { gsap } from 'gsap';
import { ease, setLoaderExit, setLoaderFormat } from '@/engine';

const ROWS = 8;
type Row = { li: HTMLLIElement; bar: HTMLElement; ms: HTMLElement; start: number; end: number };

const label = (name: string) => {
  const base = name.split('?')[0]!.split('/').pop() || name;
  return base.replace(/-[A-Za-z0-9_]{6,12}(?=\.[a-z0-9]+$)/i, '');
};

function startWaterfall(list: HTMLElement) {
  const rows: Row[] = [];
  let scale = 1;
  const layout = () => {
    scale = Math.max(1, ...rows.map((r) => r.end));
    for (const r of rows) {
      r.li.style.setProperty('--x', String(r.start / scale));
      r.li.style.setProperty('--w', String(Math.max(0.004, (r.end - r.start) / scale)));
    }
  };
  const add = (e: PerformanceResourceTiming) => {
    if (rows.length >= ROWS) return; // fixed rows: nothing in the loader ever moves
    if (e.duration <= 0 && e.responseEnd <= 0) return;
    const li = document.createElement('li');
    li.className = 'loader__row';
    const file = document.createElement('span');
    file.className = 'loader__file t-xs';
    file.textContent = label(e.name);
    const track = document.createElement('span');
    track.className = 'loader__track';
    const bar = document.createElement('i');
    track.appendChild(bar);
    const ms = document.createElement('span');
    ms.className = 'loader__ms num';
    ms.textContent = `${Math.round(e.duration)} ms`;
    li.append(file, track, ms);
    list.appendChild(li);
    rows.push({ li, bar, ms, start: e.startTime, end: e.responseEnd || e.startTime + e.duration });
    layout();
    gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: ease.span });
  };
  if (typeof PerformanceObserver === 'undefined') return () => {};
  const po = new PerformanceObserver((l) => (l.getEntries() as PerformanceResourceTiming[]).forEach(add));
  try { po.observe({ type: 'resource', buffered: true }); } catch { return () => {}; }
  return () => po.disconnect();
}

export function startLoader() {
  const root = document.getElementById('loader');
  const html = document.documentElement.classList;
  if (!root || !html.contains('motion') || !html.contains('first-visit')) return;
  const list = root.querySelector<HTMLElement>('[data-waterfall]');
  const stop = list ? startWaterfall(list) : () => {};
  setLoaderFormat(() => `${Math.round(performance.now())} ms`);
  setLoaderExit((el) => {
    stop();
    const rows = el.querySelectorAll('.loader__row');
    const axis = el.querySelector<HTMLElement>('[data-loader-bar]');
    const ruler = document.querySelector<HTMLElement>('[data-trace-ruler]');
    const main = document.getElementById('main');
    const tl = gsap.timeline();
    if (rows.length) tl.to(rows, { scaleY: 0, transformOrigin: '50% 100%', duration: 0.15, stagger: 0.012, ease: ease.inOut }, 0);
    if (axis) {
      const a = axis.getBoundingClientRect();
      const target = ruler ? ruler.getBoundingClientRect().bottom : main ? main.getBoundingClientRect().top : 0;
      tl.to(axis, { y: target - a.top, duration: 0.35, ease: ease.inOut }, 0.05);
    }
    tl.to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.3, ease: ease.inOut }, 0.25);
    return tl;
  });
}
