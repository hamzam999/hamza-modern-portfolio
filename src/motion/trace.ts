// The one driver module for "Zoom the trace" (DESIGN 10). Owns p, zoom, focusT, lens and focusIndex,
// and fans them out to the bars (translate/scale), lanes, ticks, notes, caption and GL uniforms.
// One clock: a gsap.ticker callback that only runs while the stage is on screen.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { glUniform, onPage } from '@/engine';
import { idle } from './idle';
import { startMeter } from './meter';
import { buildMap, clamp, easeInOut, lerp, smoothstep, type TraceInput } from './traceLayout';

type BarRef = TraceInput & {
  el: HTMLElement; fig: HTMLElement | null; label: HTMLElement | null; cover: HTMLElement[]; slug: string; chapter: number;
  L: number; B: number; labelW: number; wide: boolean; slit: boolean; lastFocus: number;
};
type Placed = { el: HTMLElement; t: number; d: number; L: number; B: number };

const GAP = 2;
const COVER_PAD = 12; // visible left inset of a type-only cover inside a bar (its own inline padding is 0 in home-hero-trace.css)
const SLAT_MIN = 110; // narrower than this a slat is solid ink with one vertical label
const SLIT_LABEL = 16; // vertical label thickness in px
const SLIT = 24; // a slice is never narrower than a 24 px target (WCAG 2.5.8); the layout pushes neighbours right to keep it
const REST_LENS = 0; // at rest the timeline is linear: even year ticks, no fisheye bunching
const q = <T extends HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel);
const qa = <T extends HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll<T>(sel)];
const num = (v: string | undefined) => parseFloat(v || '0');

export function startConcept() {
  startMeter();
  return onPageTrace();
}


function onPageTrace() {
  return onPage(() => {
    const wrap = q(document, '[data-trace-wrap]');
    const cls = document.documentElement.classList;
    if (!wrap || !cls.contains('motion')) return;
    if (cls.contains('gl-ok') && matchMedia('(min-width: 1024px)').matches) return glTrace(wrap);
    if (matchMedia('(max-width: 767px)').matches) return phoneRows(wrap);
  });
}

/** Phone: one ScrollTrigger per featured row; the row crossing the viewport middle is open. */
function phoneRows(wrap: HTMLElement) {
  const rows = qa(wrap, '.trace__item[data-featured] a.bar');
  rows.forEach((bar) => {
    ScrollTrigger.create({
      trigger: bar, start: 'top 55%', end: 'bottom 45%',
      onToggle: (s) => bar.classList.toggle('is-open', s.isActive),
    });
  });
}

function glTrace(wrap: HTMLElement) {
  const stageN = q(wrap, '[data-trace-stage]');
  const heroN = q(wrap, '[data-hero]');
  const sectionN = q(wrap, '[data-trace]');
  const boxN = q(wrap, '[data-trace-box]');
  const barsN = q(wrap, '[data-trace-bars]');
  const nextN = q(wrap, '.bar--next');
  if (!stageN || !heroN || !sectionN || !boxN || !barsN || !nextN) return;
  const stage = stageN, hero = heroN, section = sectionN, box = boxN, barsEl = barsN, next = nextN;
  const root = document.documentElement;

  const bars: BarRef[] = qa(barsEl, 'a.bar:not(.bar--next)').map((el) => ({
    el, fig: q(el, '[data-flip-src]'), label: q(el, '.bar__label'), cover: qa(el, '.type-cover > *'), slug: el.dataset.slug || '',
    chapter: Math.round(num(el.dataset.chapter)), t: num(el.dataset.t), d: num(el.dataset.d),
    L: 0, B: 1, labelW: 80, wide: false, slit: false, lastFocus: 0,
  }));
  if (!bars.length) return;
  // Main-row slices in time order (the GeSIM sub-row is its own lane and is not pushed).
  const order = bars.map((_, i) => i).filter((i) => num(bars[i]!.el.dataset.sub) === 0).sort((a, b) => bars[a]!.t - bars[b]!.t || a - b);
  let lastEdge = 0;
  const chapters = bars.filter((b) => b.chapter >= 0).sort((a, b) => a.chapter - b.chapter);
  const centre = (b: TraceInput) => b.t + b.d / 2;
  const nextT = num(next.dataset.t);
  const T1 = nextT + num(next.dataset.d);
  const ticks: Placed[] = qa(wrap, '.tick').map((el) => ({ el, t: num(el.dataset.t), d: 0, L: 0, B: 0 }));
  const ticksDesc = [...ticks].sort((a, b) => b.t - a.t);
  const roles: Placed[] = qa(wrap, '.role').map((el) => ({ el, t: num(el.dataset.t), d: num(el.dataset.d), L: 0, B: 1 }));
  const notes: Placed[] = qa(wrap, '.note').map((el) => ({ el, t: num(el.dataset.t), d: 0, L: 0, B: 0 }));
  const nextP: Placed = { el: next, t: nextT, d: num(next.dataset.d), L: 0, B: 1 };
  const flags = qa(wrap, '.note--flag');
  const cap = q(wrap, '[data-caption]');
  const capParts = cap ? qa(cap, '[data-caption-title], [data-caption-line], .caption__meta') : [];
  const capRole = cap ? q(cap, '[data-caption-role]') : null;
  const capYear = cap ? q(cap, '[data-caption-year]') : null;
  const capStack = cap ? q(cap, '[data-caption-stack]') : null;

  let W = 1;
  let rowH = 100;
  let riseDist = 0; // how far the trace box travels up so it ends at 22svh
  const offsetIn = (el: HTMLElement, anc: HTMLElement) => {
    let y = 0;
    let n: HTMLElement | null = el;
    while (n && n !== anc) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
    return y;
  };
  const measure = () => {
    W = barsEl.clientWidth || 1;
    const main = bars.find((b) => num(b.el.dataset.sub) === 0) ?? bars[0]!;
    rowH = main.el.offsetHeight || 100;
    for (const b of bars) {
      b.L = b.el.offsetLeft; b.B = b.el.offsetWidth || 1;
      b.labelW = (b.label?.scrollWidth ?? 80) + 12;
    }
    riseDist = Math.max(0, offsetIn(box, stage) - 0.22 * innerHeight);
    for (const p of [...ticks, ...roles, ...notes, nextP]) { p.L = p.el.offsetLeft; p.B = p.el.offsetWidth || 1; }
  };

  // ---- state -------------------------------------------------------------------------------
  let p = 0;
  const cur = { focusT: centre(chapters[0] ?? bars[0]!), lens: REST_LENS };
  const placed = bars.map(() => ({ x: 0, w: 0 }));
  const ptr = { w: 0, x: 0.5, y: 0, t: 0, bar: 0, lastMove: -1e9, over: false };
  let kb = -1;
  let idleAmt = 0;
  let shownFocus = -1;
  let capTl: gsap.core.Timeline | null = null;
  let booting = true;

  const domainT0 = () => lerp(2020, 2024, easeInOut(smoothstep(0.18, 0.40, p)));
  // The rest domain ends 1.5 yr after the zoom domain (REST_DOMAIN in content/trace.ts) and eases to it with the start.
  const domainT1 = () => lerp(T1 + 1.5, T1, easeInOut(smoothstep(0.18, 0.40, p)));

  function scrollTarget() {
    const c = clamp((p - 0.40) / 0.1 - 0.5, 0, chapters.length - 1);
    const i = Math.min(Math.floor(c), chapters.length - 2);
    const f = c - i;
    const a = centre(chapters[i]!);
    const b = centre(chapters[i + 1] ?? chapters[i]!);
    const dwell = smoothstep(0.3, 0.7, f);
    const at = lerp(a, b, dwell);
    const rest = centre(chapters[0]!);
    const focusT = p < 0.40 ? rest : at;
    const lens = Math.max(REST_LENS * (1 - smoothstep(0.12, 0.28, p)), smoothstep(0.30, 0.42, p));
    const bar = chapters[clamp(Math.round(c), 0, chapters.length - 1)]!;
    return { focusT, lens, bar: bars.indexOf(bar) };
  }

  const tick = () => apply(false);
  function apply(instant = false) {
    const dr = instant ? 1 : gsap.ticker.deltaRatio();
    p = st.progress;
    const sc = scrollTarget();
    const now = performance.now();
    const t0 = domainT0();
    let tgtT = sc.focusT;
    let tgtLens = sc.lens;
    let focusBar: number | undefined = sc.bar;
    if (kb >= 0) {
      tgtT = centre(bars[kb]!); tgtLens = 1; focusBar = kb;
    } else if (ptr.w > 0.001) {
      // The bar under the pointer in the CURRENT (warped) layout becomes the focus, so hovering inside
      // an open window is stable and moving across slits walks the focus bar by bar.
      const px = ptr.x * W;
      let hit = -1;
      let near = 0;
      let nd = Infinity;
      for (let i = 0; i < bars.length; i++) {
        const pl = placed[i]!;
        const sub = num(bars[i]!.el.dataset.sub);
        if (px >= pl.x - 1 && px <= pl.x + pl.w + 1 && sub === (ptr.y > 0.6 ? 1 : 0)) { hit = i; break; }
        const d = Math.abs(pl.x + pl.w / 2 - px);
        if (d < nd) { nd = d; near = i; }
      }
      ptr.bar = hit >= 0 ? hit : near;
      tgtT = lerp(sc.focusT, centre(bars[ptr.bar]!), ptr.w);
      tgtLens = lerp(sc.lens, 1, ptr.w);
      if (ptr.w > 0.5) focusBar = ptr.bar;
    }
    // Smooth toward the target (lerp factor 1 - 0.88^deltaRatio), instant on the first frame.
    const k = instant ? 1 : 1 - Math.pow(0.88, dr);
    cur.focusT += (tgtT - cur.focusT) * k;
    cur.lens += (tgtLens - cur.lens) * k;
    // Idle: after 2 s without pointer the focus and the lens breathe a little.
    const idleOn = kb < 0 && ptr.w < 0.01 && now - ptr.lastMove > 2000 && p > 0.02; // the first screen holds still
    idleAmt += ((idleOn ? 1 : 0) - idleAmt) * (instant ? 0 : 0.03 * dr);
    const focusT = cur.focusT + 0.06 * Math.sin(idle.t * 0.35) * idleAmt;
    const lens = clamp(cur.lens + 0.08 * Math.sin(idle.t * 0.5) * idleAmt, 0, 1);

    const { map, focusIndex } = buildMap(bars, { t0, t1: domainT1(), W, rowH, focusT, lens, gap: GAP, slit: SLIT, focus: focusBar });
    const target = lens * Math.min(rowH * 1.6, 0.45 * W);
    const span = Math.max(1, target - SLIT);

    // Place every slice: time position from the fisheye, then a left-to-right pass so that no main-row slice is
    // narrower than SLIT and none overlaps its neighbour (dense stretches push later slices right a little).
    const xs = bars.map((b) => map(b.t));
    const ws = bars.map((b, i) => Math.max(SLIT, map(b.t + b.d) - xs[i]! - GAP));
    let edge = -Infinity;
    for (const i of order) {
      const x = Math.max(xs[i]!, edge);
      xs[i] = x;
      edge = x + ws[i]! + GAP;
    }
    lastEdge = edge;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i]!;
      const x = xs[i]!;
      const w = ws[i]!;
      placed[i]!.x = x; placed[i]!.w = w;
      const sx = w / b.B;
      b.el.style.translate = `${x - b.L}px 0`;
      b.el.style.scale = `${sx} 1`;
      // Type-only covers keep their natural proportions: the slice is a crop of the card, never a stretched one.
      for (const c of b.cover) {
        c.style.scale = `${1 / sx} 1`;
        c.style.translate = `${COVER_PAD / sx}px 0`; // keeps a 12 px inset visible while the bar is scaled
      }
      if (b.label) {
        b.label.style.scale = `${1 / sx} 1`;
        const slit = num(b.el.dataset.sub) === 0 && w < SLAT_MIN;
        const wide = !slit && w > Math.max(56, b.labelW);
        if (wide !== b.wide) { b.wide = wide; b.el.classList.toggle('is-wide', wide); }
        if (slit !== b.slit) { b.slit = slit; b.el.classList.toggle('is-slit', slit); if (!slit) b.label.style.left = ''; }
        if (slit) b.label.style.left = `${(b.B - SLIT_LABEL / sx) / 2}px`;
      }
      if (b.fig) glUniform(b.fig, 'uFocus', clamp((w - SLIT) / span, 0, 1));
    }
    for (const r of roles) {
      const x = map(r.t);
      r.el.style.translate = `${x - r.L}px 0`;
      r.el.style.width = `${Math.max(0, map(r.t + r.d) - x - GAP)}px`;
    }
    { const x = Math.max(map(nextP.t), lastEdge); next.style.translate = `${x - nextP.L}px 0`; next.style.width = `${Math.max(SLIT, map(nextP.t + nextP.d) - x, Math.min(W - x, 150))}px`; }
    let lastX = Infinity; // thin the ruler: a year label is dropped when it would sit on its right neighbour
    for (const n of ticksDesc) {
      const x = map(n.t);
      n.el.style.translate = `${x - n.L}px 0`;
      const show = x < lastX - 40 && x > -4;
      n.el.style.visibility = show ? '' : 'hidden';
      if (show) lastX = x;
    }
    for (const n of notes) { const x = map(n.t); n.el.style.translate = `${x - n.L}px 0`; n.el.style.visibility = x < 0 || x > W - 20 ? 'hidden' : ''; }

    // Hero scroll-out (p 0 to 0.18): the block retracts upward and the trace box rises to fill.
    const h = clamp(p / 0.18, 0, 1);
    hero.style.translate = `0 ${-100 * h}%`;
    hero.style.clipPath = h > 0 ? `inset(0 0 ${100 * h}% 0)` : '';
    box.style.translate = `0 ${-riseDist * h}px`;
    (hero.querySelector('.hero__ctas') as HTMLElement | null)?.toggleAttribute('inert', h > 0.9);

    const zoomed = smoothstep(0.18, 0.40, p) > 0.02;
    section.classList.toggle('is-zoomed', zoomed);
    const fb = bars[focusIndex]!;
    for (const f of flags) f.classList.toggle('is-on', zoomed && f.dataset.slug === fb.slug);
    if (focusIndex !== shownFocus) { shownFocus = focusIndex; swapCaption(fb, zoomed); }
  }

  function swapCaption(b: BarRef, animate: boolean) {
    if (!cap) return;
    const text = () => {
      const [title, line, meta] = capParts as [HTMLElement, HTMLElement, HTMLElement];
      if (title) title.textContent = q(b.el, '.bar__title')?.textContent ?? '';
      const desc = document.getElementById(b.el.getAttribute('aria-describedby') || '');
      if (line) line.textContent = desc?.firstChild?.textContent?.trim() ?? '';
      if (capRole) capRole.textContent = q(desc ?? document, '.bar__role')?.textContent?.trim() ?? '';
      if (capYear) capYear.textContent = q(b.el, '.bar__year')?.textContent ?? '';
      // data-stack is on every bar; if it is ever empty, drop it with its separator.
      const stack = b.el.dataset.stack || '';
      if (capStack) capStack.textContent = stack;
      const sep = capStack?.previousSibling;
      if (sep) sep.textContent = stack ? ' | ' : '';
      void meta;
    };
    capTl?.kill();
    gsap.set(capParts, { clearProps: 'clipPath' });
    if (!animate || booting) { text(); return; }
    capTl = gsap.timeline()
      .to(capParts, { clipPath: 'inset(0 0 0 100%)', duration: 0.25, ease: 'expo.in' })
      .add(text)
      .fromTo(capParts, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', duration: 0.45, ease: 'span', stagger: 0.05 });
  }

  // ---- inputs ------------------------------------------------------------------------------
  const st = ScrollTrigger.create({ trigger: wrap, start: 'top top', end: 'bottom bottom', invalidateOnRefresh: true });
  const vis = ScrollTrigger.create({
    trigger: wrap, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { if (s.isActive) gsap.ticker.add(tick); else gsap.ticker.remove(tick); },
  });
  const onPointer = (e: PointerEvent) => {
    const r = barsEl.getBoundingClientRect();
    ptr.x = clamp((e.clientX - r.left) / r.width, 0, 1);
    ptr.y = clamp((e.clientY - r.top) / r.height, 0, 1);
    ptr.lastMove = performance.now();
  };
  let pwTween: gsap.core.Tween | null = null;
  const onEnter = (e: PointerEvent) => { onPointer(e); ptr.over = true; pwTween?.kill(); pwTween = gsap.to(ptr, { w: 1, duration: 0.4, ease: 'power3.out' }); };
  const onLeave = () => { ptr.over = false; ptr.lastMove = performance.now(); pwTween?.kill(); pwTween = gsap.to(ptr, { w: 0, duration: 0.6, ease: 'power3.out' }); };
  const onFocusIn = (e: FocusEvent) => { const i = bars.findIndex((b) => b.el === e.target); if (i >= 0) kb = i; };
  const onFocusOut = () => { kb = -1; };
  box.addEventListener('pointermove', onPointer, { passive: true });
  box.addEventListener('pointerenter', onEnter);
  box.addEventListener('pointerleave', onLeave);
  barsEl.addEventListener('focusin', onFocusIn);
  barsEl.addEventListener('focusout', onFocusOut);
  const onRefresh = () => { measure(); apply(true); };
  ScrollTrigger.addEventListener('refresh', onRefresh);

  // First frame, synchronously, before the loader exits (no jump afterwards).
  measure();
  apply(true);
  booting = false;
  const failTimer = window.setTimeout(() => { if (!root.classList.contains('gl-on')) root.classList.add('gl-failed'); }, 6000);

  return () => {
    window.clearTimeout(failTimer);
    gsap.ticker.remove(tick);
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    box.removeEventListener('pointermove', onPointer);
    box.removeEventListener('pointerenter', onEnter);
    box.removeEventListener('pointerleave', onLeave);
    barsEl.removeEventListener('focusin', onFocusIn);
    barsEl.removeEventListener('focusout', onFocusOut);
    pwTween?.kill();
    capTl?.kill();
    st.kill();
    vis.kill();
  };
}
