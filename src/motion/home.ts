// Home page scroll animations. Everything is created inside onPage() (see setup.ts), so the engine's gsap.context reverts
// it on navigation; the few DOM edits GSAP does not track are undone by the cleanup this returns.
// Hidden starting states are CSS under html.motion:not(.anim-off). If anything below throws, .anim-off is added and the
// page shows its final, plain state. Reduced motion (no html.motion) only gets the rail and the progress bar, with no easing.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { SECTIONS } from '@/content/site';
import { layoutRoadmap, nodeMarks } from '@/components/sections/roadmap';
import { ease, prefersReducedMotion } from '@/engine/env';

type Intro = gsap.core.Timeline;
type Undo = () => void;

const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const TOP = 0.12; // pinned titles sit at 12% of the viewport
const STICKY_TOP = 88; // .card top in home.css

export function initHome(intro: Intro): Undo | void {
  const main = document.querySelector<HTMLElement>('main.home');
  if (!main) return;
  const undo: Undo[] = [];
  const root = document.documentElement.classList;
  const motion = !prefersReducedMotion();
  try {
    const mm = motion ? gsap.matchMedia() : null;
    if (mm) undo.push(() => mm.revert());
    if (motion) undo.push(heroIntro(main, intro));
    undo.push(rail(motion));
    if (mm) relayout(main, undo);
    if (mm) {
      headings(main, intro);
      words(main, intro);
      counts(main, undo);
      skillsPicker(main, undo);
      wipes(main, undo);
      marquee(main, undo);
      typewriter(main, undo);
      roadmap(main);
      frameStrip(main);
      mm.add('(min-width: 1000px)', () => processLine(main, true));
      mm.add('(max-width: 999px)', () => processLine(main, false));
      mm.add('(min-width: 901px)', () => { pinTitles(main); stack(main); });
    }
  } catch (e) {
    root.add('anim-off');
    undo.push(() => root.remove('anim-off'));
    if (import.meta.env.DEV) console.warn('home motion failed, showing the plain page', e);
  }
  return () => undo.splice(0).reverse().forEach((u) => u());
}

/**
 * 0. Hero intro: the letters of MOHAMMAD / HAMZA start scattered inside the hero (poses rendered into each letter's custom properties by
 * Hero.tsx, so the first paint already shows the text), then fly into place in a shuffled order, about 1.1 s in all. The blue highlight behind
 * HAMZA wipes in as the last letters land; 300 ms after they land the role line, offer line, chips, buttons and the captures fade up one by one.
 * Only transform, filter and opacity move, and the letters are cleared back to their natural state at the end. A scroll, key press or touch
 * before the end finishes the intro on the spot. It is part of the page intro timeline: one clock, one revert.
 */
function heroIntro(main: HTMLElement, intro: Intro): Undo {
  const sec = main.querySelector<HTMLElement>('#hero');
  const h1 = sec?.querySelector<HTMLElement>('.s1__name');
  const rest = sec?.querySelector<HTMLElement>('.s1__rest');
  if (!sec || !h1 || !rest || !document.documentElement.classList.contains('motion')) return () => {};
  const letters = $$('.ch', h1);
  const l2 = h1.querySelector<HTMLElement>('.l2');
  const parts = $$(':scope > *:not(.lead)', rest); // the lead stays visible from the first paint (it is the LCP in the longer languages)
  const floats = $$('.float', sec);
  const marks = $$('.lead mark', rest);
  const FLIGHT = 0.8; // one letter's flight, seconds
  const delays = letters.map((el) => parseFloat(el.style.getPropertyValue('--d')) || 0);
  const landed = Math.max(0, ...delays) + FLIGHT; // about 1.1 s

  // Take over from the stylesheet's scattered pose in the same frame: the same numbers go inline, then [data-intro] goes.
  letters.forEach((el) => {
    gsap.set(el, { x: gsap.getProperty(el, 'x'), y: gsap.getProperty(el, 'y'), rotation: gsap.getProperty(el, 'rotation'), scale: gsap.getProperty(el, 'scaleX'), filter: getComputedStyle(el).filter });
  });
  gsap.set([...parts, ...floats], { opacity: 0, y: 28 });
  if (l2) gsap.set(l2, { '--lw': 0 });
  if (marks.length) gsap.set(marks, { '--hw': 0 });
  sec.removeAttribute('data-intro');

  const settle = () => {
    gsap.set(letters, { clearProps: 'all' });
    gsap.set([...parts, ...floats], { clearProps: 'opacity,transform' });
    if (l2) gsap.set(l2, { '--lw': 1 });
    if (marks.length) gsap.set(marks, { '--hw': 1 });
  };
  const tl = gsap.timeline({ paused: true, onComplete: settle }); // played by the page intro; its own clock so an early finish sticks
  tl.to(letters, { x: 0, y: 0, rotation: 0, scale: 1, filter: 'blur(0px)', duration: FLIGHT, ease: 'power4.out', stagger: (i: number) => delays[i] ?? 0 }, 0);
  if (l2) tl.to(l2, { '--lw': 1, duration: 0.45, ease: ease.span }, landed - 0.25);
  tl.to([...parts, ...floats], { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05 }, landed + 0.3);
  if (marks.length) tl.to(marks, { '--hw': 1, duration: 0.5, stagger: 0.12, ease: ease.span }, landed + 0.45);
  intro.add(() => { tl.play(); }, 0);

  // Any scroll or input before the end finishes the intro now, so nothing waits on it.
  const EVENTS = ['wheel', 'touchmove', 'keydown', 'scroll', 'pointerdown'] as const;
  const stop = () => EVENTS.forEach((e) => window.removeEventListener(e, finish));
  const finish = (e: Event) => {
    if (e.type === 'scroll' && scrollY < 8) return; // the scroll reset at boot is not the visitor
    stop();
    if (tl.progress() < 1) tl.progress(1, false);
  };
  EVENTS.forEach((e) => window.addEventListener(e, finish, { passive: true }));
  return stop;
}

/** 9. Side rail: aria-current follows the section, the line fills between dots, the top bar follows page progress. */
function rail(motion: boolean): Undo {
  const dots = $$<HTMLAnchorElement>('.dots a');
  const fill = document.querySelector<HTMLElement>('.dots__fill');
  const prog = document.querySelector<HTMLElement>('.prog');
  const bar = prog?.querySelector<HTMLElement>('.prog__bar') ?? null;
  const readout = prog?.querySelector<HTMLElement>('.prog__ms') ?? null;
  const ms = readout?.querySelector('b') ?? null;
  let stopMeter: Undo = () => {};
  if (motion && readout && ms) {
    // The real frame time, smoothed, from the one GSAP clock; it is written about four times a second so it stays readable.
    let avg = 16.7;
    let since = 0;
    const tick = (_t: number, dt: number) => {
      if (document.hidden || dt <= 0 || dt > 250) return;
      avg += (dt - avg) * 0.08;
      since += dt;
      if (since < 250) return;
      since = 0;
      ms.textContent = avg.toFixed(1);
      readout.classList.toggle('is-over', avg > 16.7 * 1.25);
    };
    gsap.ticker.add(tick);
    stopMeter = () => gsap.ticker.remove(tick);
  }
  const secs = SECTIONS.map((s) => document.getElementById(s.id));
  if (prog) {
    gsap.set(prog, { opacity: 1 });
    gsap.set(bar ?? prog, { scaleX: 0 });
    const set = gsap.quickSetter(bar ?? prog, 'scaleX');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => set(self.progress) });
  }
  if (!dots.length) return stopMeter;
  const nav = document.querySelector<HTMLElement>('.dots');
  const end = document.getElementById('contact') ?? document.querySelector<HTMLElement>('footer');
  const setCurrent = (i: number) => {
    dots.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  if (end) ScrollTrigger.create({ trigger: end, start: 'top 60%', end: 'max', onToggle: (self) => nav?.classList.toggle('at-end', self.isActive) });
  secs.forEach((el, i) => {
    if (!el) return;
    const st = ScrollTrigger.create({ trigger: el, start: 'top 50%', end: 'bottom 50%', onToggle: (self) => { if (self.isActive) setCurrent(i); } });
    if (st.isActive) setCurrent(i);
  });
  if (!fill) return stopMeter;
  const n = secs.length;
  gsap.set(fill, { autoAlpha: 1, scaleY: 0 });
  for (let i = 0; i < n - 1; i++) {
    const a = secs[i];
    const b = secs[i + 1];
    if (!a || !b) continue;
    gsap.fromTo(fill, { scaleY: i / (n - 1) }, {
      scaleY: (i + 1) / (n - 1), ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: a, endTrigger: b, start: i === 0 ? 0 : 'top 50%', end: 'top 50%', scrub: true },
    });
  }
  return stopMeter;
}

/** 1 + 2. Display headings: line mask reveal, then the highlighter wipes across the marks. */
function headings(main: HTMLElement, intro: Intro) {
  $$('[data-lines]', main).forEach((el) => {
    const hero = !!el.closest('.s1__name');
    const delay = el.classList.contains('l2') ? 0.14 : 0;
    const s = { req: false, done: false, tween: undefined as gsap.core.Tween | undefined, wiped: false };
    if (hero) intro.add(() => { s.req = true; s.tween?.play(); }, 0);
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true, aria: 'none', linesClass: 'split-ln', maskClass: 'split-mask',
      onSplit(self) {
        gsap.set(el, { visibility: 'visible' });
        if (s.done) return;
        s.tween = gsap.fromTo(self.lines, { yPercent: 110 }, {
          yPercent: 0, duration: hero ? 0.8 : 1.1, stagger: 0.08, delay, ease: ease.out, paused: hero && !s.req,
          onComplete: () => { s.done = true; },
          scrollTrigger: hero ? undefined : { trigger: el, start: 'top 88%', once: true },
        });
        if (!s.wiped && el.querySelector('mark')) {
          s.wiped = true; // the var is inherited by every mark in every line
          gsap.fromTo(el, { '--hw': 0 }, {
            '--hw': 1, duration: 0.9, delay: 0.55, ease: ease.span,
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          });
        }
        return s.tween;
      },
    });
  });
}

/** 4. Word by word: the hero lead plays with the intro, other lines are scrubbed to scroll (opacity .62 to 1: the lowest value that keeps AA contrast for ink on cream). */
function words(main: HTMLElement, intro: Intro) {
  $$('[data-words]', main).forEach((el) => {
    const isIntro = el.dataset.words === 'intro';
    const s = { req: false, tween: undefined as gsap.core.Tween | undefined, marked: false };
    if (isIntro) intro.add(() => { s.req = true; s.tween?.play(); }, 0.35);
    SplitText.create(el, {
      type: 'words', autoSplit: true, aria: 'none', // real text stays in order; an aria-label on a <p> is not allowed
      onSplit(self) {
        gsap.set(el, { visibility: 'visible' });
        s.tween = gsap.fromTo(self.words, { opacity: 0.62 }, isIntro
          ? { opacity: 1, duration: 0.5, stagger: 0.045, ease: 'none', paused: !s.req }
          : { opacity: 1, ease: 'none', stagger: 0.12, duration: 0.6, scrollTrigger: { trigger: el, start: 'top 88%', end: 'bottom 55%', scrub: true } });
        const marks = $$('mark', el);
        if (isIntro && !s.marked && marks.length) {
          s.marked = true; // 2. the hero marks wipe in after their words
          intro.add(gsap.fromTo(marks, { '--hw': 0 }, { '--hw': 1, duration: 0.9, stagger: 0.3, ease: ease.span }), 1.1);
        }
        return s.tween;
      },
    });
  });
}

/** 5. Count-up, once, at 60% visible. The server HTML holds the final number. */
function counts(main: HTMLElement, undo: Undo[]) {
  $$('[data-count]', main).forEach((el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? '';
    const original = el.textContent;
    if (!Number.isFinite(target)) return;
    const o = { v: 0 };
    const paint = () => { el.textContent = `${Math.round(o.v)}${suffix}`; };
    paint();
    undo.push(() => { el.textContent = original; });
    gsap.to(o, {
      v: target, duration: 1.6, ease: 'back.out(1.15)', onUpdate: paint, onComplete: () => { o.v = target; paint(); },
      scrollTrigger: { trigger: el, start: () => `top ${innerHeight - el.offsetHeight * 0.6}px`, once: true, invalidateOnRefresh: true },
    });
  });
}

/**
 * Skills picker: the active category's fill slides between tabs (one indicator element, transform plus size), the new panel's pills
 * fade in on a 30 ms stagger and its "N skills" badge counts up. Driven by aria-selected on the tabs, so React owns the state and this
 * only dresses it. Without html.motion (reduced motion) none of this exists and the active tab is simply filled.
 */
function skillsPicker(main: HTMLElement, undo: Undo[]) {
  const list = main.querySelector<HTMLElement>('.sk2__tabs');
  const ind = list?.querySelector<HTMLElement>('.sk2__ind');
  if (!list || !ind) return;
  const tabs = $$('[role="tab"]', list);
  const active = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  let shown = false;
  const place = (animate: boolean) => {
    const t = active();
    if (!t || !t.offsetWidth) return; // tablist is hidden until the picker hydrates
    const to = { x: t.offsetLeft, y: t.offsetTop, width: t.offsetWidth, height: t.offsetHeight, backgroundColor: getComputedStyle(t).getPropertyValue('--tone').trim() };
    if (shown && animate) gsap.to(ind, { ...to, duration: 0.45, ease: ease.span, overwrite: true });
    else gsap.set(ind, to);
    if (!shown) { shown = true; list.dataset.ind = '1'; }
  };
  const ro = new ResizeObserver(() => place(false));
  ro.observe(list);
  tabs.forEach((t) => ro.observe(t));
  place(false);
  let last = active();
  const mo = new MutationObserver(() => {
    const t = active();
    if (!t || t === last) return;
    last = t;
    place(true);
    const panel = main.querySelector<HTMLElement>('.sk2__panel.is-active');
    const pills = panel ? $$('.sk2__pill', panel).map((b) => b.parentElement as HTMLElement) : [];
    gsap.fromTo(pills, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: ease.out, stagger: 0.03, overwrite: true, clearProps: 'opacity,transform' });
    const badge = panel?.querySelector<HTMLElement>('.sk2__badge');
    if (badge) {
      const n = Number(badge.dataset.n);
      const o = { v: 0 };
      const paint = () => { badge.textContent = (badge.dataset.fmt ?? '{n}').replace('{n}', String(Math.round(o.v))); };
      gsap.to(o, { v: n, duration: 0.6, ease: 'power2.out', onUpdate: paint, onComplete: () => { o.v = n; paint(); } });
    }
    requestAnimationFrame(() => ScrollTrigger.refresh()); // panels differ in height on phones
  });
  mo.observe(list, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
  undo.push(() => {
    mo.disconnect();
    ro.disconnect();
    const pills = $$('.sk2__pill', main).map((b) => b.parentElement as HTMLElement);
    gsap.killTweensOf([ind, ...pills]);
    gsap.set([ind, ...pills], { clearProps: 'all' });
    delete list.dataset.ind;
    $$('.sk2__badge', main).forEach((b) => { b.textContent = (b.dataset.fmt ?? '{n}').replace('{n}', b.dataset.n ?? ''); });
  });
}

/** 8. Colour wipe: the section's top region starts in the previous colour and its own colour rises through it. */
function wipes(main: HTMLElement, undo: Undo[]) {
  $$('.sec', main).forEach((sec, i) => {
    if (i === 0) return;
    const w = document.createElement('i');
    w.className = 'wipe';
    w.setAttribute('aria-hidden', 'true');
    sec.prepend(w);
    undo.push(() => w.remove());
    gsap.fromTo(w, { clipPath: 'inset(0% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 100% 0%)', ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 30%', scrub: true },
    });
  });
}

/** 13. The line draws through the six steps in reading order (a bar down the side on phones) and each number pops when the line reaches it. */
function processLine(main: HTMLElement, wide: boolean): Undo | void {
  const list = main.querySelector<HTMLElement>('.mt');
  const line = list?.querySelector<HTMLElement>('.mt__line');
  const path = line?.querySelector<SVGPathElement>('.mt__path');
  if (!list || !line || (wide && !path)) return;
  let ro: ResizeObserver | undefined;
  let along: number[] = [0, 0.137, 0.27, 0.727, 0.863, 1];
  if (wide) {
    // Redraw the line in real pixels (the server version is a stretched estimate): across row one, through the gap, across row two.
    const svg = line.querySelector<SVGSVGElement>('svg')!;
    const draw = () => {
      const cards = $$('.m', list);
      if (cards.length < 6) return;
      const c = (el: HTMLElement) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 });
      const a = c(cards[0]!);
      const b = c(cards[2]!);
      const y2 = c(cards[3]!).y;
      const ym = (cards[0]!.offsetTop + cards[0]!.offsetHeight + cards[3]!.offsetTop) / 2;
      const k = Math.min(200, (b.x - a.x) * 0.3);
      svg.setAttribute('viewBox', `0 0 ${list.offsetWidth} ${list.offsetHeight}`);
      svg.setAttribute('preserveAspectRatio', 'none');
      path!.removeAttribute('vector-effect');
      path!.setAttribute('d', `M ${a.x} ${a.y} H ${b.x} C ${b.x} ${ym} ${b.x - k / 2} ${ym} ${b.x - k} ${ym} H ${a.x + k} C ${a.x + k / 2} ${ym} ${a.x} ${ym} ${a.x} ${y2} H ${b.x}`);
      along = nodeMarks(path!, cards.map(c));
    };
    draw();
    ro = new ResizeObserver(draw);
    ro.observe(list);
  }
  const trigger = { trigger: list, start: 'top 72%', end: 'bottom 62%', scrub: true, invalidateOnRefresh: true };
  const tw = wide
    ? gsap.fromTo(path!, { strokeDasharray: 1000, strokeDashoffset: 1000 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: trigger })
    : gsap.fromTo(line, { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, ease: 'none', scrollTrigger: trigger });
  const lineST = tw.scrollTrigger!;
  // `along` holds where each card sits along the drawn line (share of its length); a first guess until the pixel path exists.
  $$('.m .n', list).forEach((n, i) => {
    const at = () => {
      const step = n.closest<HTMLElement>('.m');
      const f = wide ? along[i]! : ((step?.offsetTop ?? 0) + n.offsetTop + n.offsetHeight / 2) / list.offsetHeight;
      return lineST.start + f * (lineST.end - lineST.start);
    };
    gsap.fromTo(n, { scale: 0.6 }, {
      scale: 1, duration: 0.55, ease: ease.spring, immediateRender: true,
      scrollTrigger: { start: at, end: () => at() + 2, toggleActions: 'play none none reverse', invalidateOnRefresh: true },
    });
  });
  return () => ro?.disconnect();
}

/**
 * Late layout changes (the skills picker collapsing to one panel after hydration, fonts, images) move everything below them, so the
 * start and end of every later trigger would be stale. Refresh once when the page height changes outside a refresh.
 */
function relayout(main: HTMLElement, undo: Undo[]) {
  let h = main.offsetHeight;
  let raf = 0;
  const sync = () => { h = main.offsetHeight; };
  ScrollTrigger.addEventListener('refresh', sync);
  const ro = new ResizeObserver(() => {
    if (Math.abs(main.offsetHeight - h) < 2) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { sync(); ScrollTrigger.refresh(); });
  });
  ro.observe(main);
  undo.push(() => { cancelAnimationFrame(raf); ro.disconnect(); ScrollTrigger.removeEventListener('refresh', sync); });
}

/**
 * 14. Experience roadmap: the winding path draws with scroll, a dot rides its tip (position from getPointAtLength, transform only)
 * and each node pops when the line reaches it. Everything is already visible before this runs.
 */
function roadmap(main: HTMLElement) {
  const rm = main.querySelector<HTMLElement>('.rm');
  const path = rm?.querySelector<SVGPathElement>('.rm__path');
  const ball = rm?.querySelector<SVGCircleElement>('.rm__ball');
  if (!rm || !path || !ball) return;
  let marks: number[] = [];
  let total = 0;
  const measure = () => {
    const pts = layoutRoadmap(rm);
    total = path.getTotalLength();
    marks = nodeMarks(path, pts);
  };
  measure();
  const setX = gsap.quickSetter(ball, 'x', 'px');
  const setY = gsap.quickSetter(ball, 'y', 'px');
  const place = (p: number) => {
    const pt = path.getPointAtLength(p * total);
    setX(pt.x);
    setY(pt.y);
  };
  place(0);
  const tw = gsap.fromTo(path, { strokeDasharray: 1000, strokeDashoffset: 1000 }, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: {
      trigger: rm, start: 'top 62%', end: 'bottom 55%', scrub: true, invalidateOnRefresh: true,
      onRefresh: measure, onUpdate: (self) => place(self.progress),
    },
  });
  const st = tw.scrollTrigger!;
  $$('.rm__dot', rm).forEach((dot, i) => {
    if (i === 0) return;
    const at = () => st.start + (marks[i] ?? 0) * (st.end - st.start);
    gsap.fromTo(dot, { scale: 0.55 }, {
      scale: 1, duration: 0.55, ease: ease.spring, immediateRender: true,
      scrollTrigger: { start: at, end: () => at() + 2, toggleActions: 'play none none reverse', invalidateOnRefresh: true },
    });
  });
}

/** 10. The ticker keeps its base speed, speeds up with scroll velocity, reverses when scrolling up and eases back. */
function marquee(main: HTMLElement, undo: Undo[]) {
  const mq = main.querySelector<HTMLElement>('.mq');
  const inner = mq?.firstElementChild as HTMLElement | null;
  if (!mq || !inner) return;
  mq.classList.add('is-js');
  undo.push(() => { mq.classList.remove('is-js'); gsap.set(inner, { clearProps: 'transform' }); });
  const set = gsap.quickSetter(inner, 'xPercent', '%');
  const base = 50 / 30; // percent per second: the old 30 s CSS loop
  let pos = 0;
  let mult = 1;
  let vel = 0;
  let seen = 0;
  let visible = true;
  ScrollTrigger.create({ trigger: mq, start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; } });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { vel = s.getVelocity(); seen = gsap.ticker.time; } });
  const tick = () => {
    if (!visible) return;
    const r = gsap.ticker.deltaRatio();
    if (gsap.ticker.time - seen > 0.12) vel *= Math.pow(0.85, r); // velocity fades when scrolling stops
    const target = Math.abs(vel) < 40 ? 1 : Math.sign(vel) * (1 + Math.min(Math.abs(vel) / 450, 5));
    mult += (target - mult) * (1 - Math.pow(0.92, r));
    pos += (base * mult * r) / 60;
    set(-(((pos % 50) + 50) % 50));
  };
  gsap.ticker.add(tick);
  undo.push(() => gsap.ticker.remove(tick));
}

/** 7. Contact line types in once; the h2 keeps its full text (aria-label), the caret blinks, then the email pulses. */
function typewriter(main: HTMLElement, undo: Undo[]) {
  const h2 = main.querySelector<HTMLElement>('[data-type]');
  if (!h2) return;
  const mail = main.querySelector<HTMLElement>('.mail');
  // Arabic letters join, so Arabic types in whole words; other scripts type letter by letter.
  const wholeWords = document.documentElement.lang === 'ar';
  const split = SplitText.create(h2, wholeWords ? { type: 'words', aria: 'auto', wordsClass: 'tw-c' } : { type: 'words,chars', aria: 'auto', charsClass: 'tw-c' });
  const chars = (wholeWords ? split.words : split.chars) as HTMLElement[];
  const n = chars.length;
  gsap.set(h2, { visibility: 'visible' });
  gsap.set(chars, { opacity: 0 });
  let shown = 0;
  let caret: HTMLElement | null = null;
  const moveCaret = (el: HTMLElement | null) => { caret?.classList.remove('tw-caret'); caret = el; caret?.classList.add('tw-caret'); };
  const typed = { i: 0 };
  const onPulseEnd = () => mail?.classList.remove('is-pulse');
  mail?.addEventListener('animationend', onPulseEnd);
  undo.push(() => { mail?.removeEventListener('animationend', onPulseEnd); mail?.classList.remove('is-pulse'); moveCaret(null); });
  gsap.to(typed, {
    i: n, duration: n * 0.055, ease: 'none',
    scrollTrigger: { trigger: h2, start: 'top 78%', once: true },
    onUpdate() {
      const k = Math.min(n, Math.floor(typed.i));
      if (k <= shown) return;
      for (; shown < k; shown++) chars[shown]!.style.opacity = '1';
      moveCaret(chars[shown - 1] ?? null);
    },
    onComplete() {
      chars.forEach((c) => { c.style.opacity = '1'; });
      moveCaret(chars[n - 1] ?? null);
      gsap.fromTo(h2, { '--hw': 0 }, { '--hw': 1, duration: 0.9, delay: 0.1, ease: ease.span });
      gsap.delayedCall(0.7, () => mail?.classList.add('is-pulse'));
      gsap.delayedCall(2.6, () => moveCaret(null));
    },
  });
}

/** 3. (desktop) "What I build" and "How I work" titles stay while their cards slide over them, then fade and release. */
function pinTitles(main: HTMLElement) {
  ['build', 'how'].forEach((id) => {
    const sec = main.querySelector<HTMLElement>(`#${id}`);
    const h2 = sec?.querySelector<HTMLElement>('h2');
    const grid = sec?.querySelector<HTMLElement>('.bento, .mt');
    if (!h2 || !grid) return;
    const y = () => innerHeight * TOP;
    // pinSpacing is off on purpose: with it on the spacer would insert the whole pin distance as blank space before the cards.
    ScrollTrigger.create({
      trigger: h2, start: `top ${TOP * 100}%`, endTrigger: grid, end: () => `bottom ${y() + h2.offsetHeight}px`,
      pin: true, pinSpacing: false, invalidateOnRefresh: true,
    });
    gsap.fromTo(h2, { opacity: 1 }, {
      opacity: 0, ease: 'none',
      scrollTrigger: { trigger: grid, start: () => `top ${y() + h2.offsetHeight + 16}px`, end: () => `top ${y() + h2.offsetHeight * 0.3}px`, scrub: true, invalidateOnRefresh: true },
    });
  });
}

/** 11. (desktop) Sticky project cards: each one scales down and dims as the next covers it. */
function stack(main: HTMLElement) {
  const cards = $$('.stack .card', main);
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) return;
    gsap.fromTo(card, { scale: 1, filter: 'brightness(1)' }, {
      scale: 0.94, filter: 'brightness(0.84)', transformOrigin: '50% 0%', ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: `top top+=${STICKY_TOP}`, scrub: true },
    });
  });
}

/** The frame budget strip fills to 6.94 ms of 16.7 once, the first time it scrolls into view. */
function frameStrip(main: HTMLElement) {
  const used = main.querySelector<HTMLElement>('.fb__used');
  if (!used) return;
  gsap.to(used, { scaleX: 1, duration: 0.9, ease: ease.span, scrollTrigger: { trigger: '.fb', start: 'top 85%', once: true } });
}
