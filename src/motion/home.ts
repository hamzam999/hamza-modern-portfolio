// Home page scroll animations. Everything is created inside onPage() (see setup.ts), so the engine's gsap.context reverts
// it on navigation; the few DOM edits GSAP does not track are undone by the cleanup this returns.
// Hidden starting states are CSS under html.motion:not(.anim-off). If anything below throws, .anim-off is added and the
// page shows its final, plain state. Reduced motion (no html.motion) only gets the rail and the progress bar, with no easing.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { SECTIONS } from '@/content/site';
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
  root.add('pose-ok'); // the name is visible whether or not the inline pose script ran (client-side arrival on /)
  const motion = !prefersReducedMotion();
  try {
    const mm = motion ? gsap.matchMedia() : null;
    if (mm) {
      undo.push(() => mm.revert());
      zoomIntro(main, mm, undo); // first: the hero pin must exist before the rail's triggers measure the page
    }
    rail();
    if (mm) {
      headings(main, intro);
      words(main, intro);
      counts(main, undo);
      boldKeys(main);
      wipes(main, undo);
      frames(main);
      processLine(main);
      marquee(main, undo);
      typewriter(main, undo);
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
 * 0. Hero zoom-out. The h1 starts huge (bottom-left anchored, cropped like a poster) and scales down to its normal size while the
 * stage stays pinned for about 1.2 screens (0.9 on phones). The rest of the hero fades and rises over the last part, the photos slide
 * in from the right. A cream offer panel (the lead and both buttons) stays pinned at the bottom from the first frame and hands over to the real ones at the end (the name stays behind it). The h1 is real text and only gets transforms from GSAP (no CSS transform on it). If the hero
 * content does not fit one screen, nothing is pinned or scaled and the page shows the plain hero (.zoom-off).
 * A focus move into the hero controls finishes the zoom; there is no snapping, scroll stays native.
 */
function zoomIntro(main: HTMLElement, mm: gsap.MatchMedia, undo: Undo[]) {
  const stage = main.querySelector<HTMLElement>('.s1__stage');
  const hero = main.querySelector<HTMLElement>('#hero');
  const h1 = stage?.querySelector<HTMLElement>('.s1__name');
  const inner = stage?.querySelector<HTMLElement>('.s1__in');
  const rest = stage?.querySelector<HTMLElement>('.s1__rest');
  if (!stage || !hero || !h1 || !inner || !rest) return;
  const root = document.documentElement.classList;
  const parts = $$(':scope > p:not(.badge), :scope > ul, :scope > .cta', rest);
  const badge = rest.querySelector<HTMLElement>('.badge');
  const floats = $$('.float', stage);
  const strip = stage.querySelector<HTMLElement>('.s1__strip');
  const marks = $$('.lead mark', rest);
  let fonts = true;
  void document.fonts?.ready.then(() => { if (fonts) ScrollTrigger.refresh(); });
  undo.push(() => { fonts = false; });

  mm.add({ wide: '(min-width: 901px)', narrow: '(max-width: 900px)' }, (ctx) => {
    const wide = Boolean(ctx.conditions?.wide);
    // Does the whole hero fit one screen? If not, skip the effect (small landscape phones).
    if (inner.offsetHeight > stage.clientHeight - 16) {
      root.add('zoom-off');
      root.remove('zoom-pose');
      return () => root.remove('zoom-off');
    }
    const dist = () => innerHeight * (wide ? 1.2 : 0.9);
    // Pose at progress 0: the h1's bottom-left point sits near the bottom of the screen, scaled so the name is cropped like a poster.
    const pose = { s: 4, x: 0, y: 0 };
    // The inline script (pose.ts) already painted the pose: while the viewport is the same, keep exactly those numbers, so the name never
    // repaints slightly larger once this code arrives (that would register as a late, bigger LCP candidate).
    const st0 = document.documentElement.style;
    const inline = root.contains('zoom-pose') && st0.getPropertyValue('--zs')
      ? { key: `${stage.clientWidth}x${stage.clientHeight}`, s: parseFloat(st0.getPropertyValue('--zs')), x: parseFloat(st0.getPropertyValue('--zx')), y: parseFloat(st0.getPropertyValue('--zy')) }
      : null;
    const measure = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (inline && inline.key === `${W}x${H}`) { pose.s = inline.s; pose.x = inline.x; pose.y = inline.y; return; }
      const w = 7.22 * parseFloat(getComputedStyle(h1).fontSize); // 7.22 em: same constant as src/motion/pose.ts
      const h = h1.offsetHeight;
      const top = 70; // below the header
      let by = H - (strip?.offsetHeight ?? 0) - 22; // the name sits just above the persistent offer panel
      // phones: about 1.8 screen widths, so MOHA / HAMZ read in full; wide: the poster crop
      pose.s = Math.max(wide ? 2.4 : 1.5, Math.min(wide ? 6 : 7, (by - top) / h, ((wide ? 3.1 : 1.8) * W) / w));
      by = Math.min(by, top + (by - top + h * pose.s) / 2); // centred in the free area when the name is shorter than it
      pose.x = Math.min(40, W * 0.05) - h1.offsetLeft;
      pose.y = by - (h1.offsetTop + h);
    };
    const zoomEase = (p: number) => (Math.pow(pose.s, 1 - p) - pose.s) / (1 - pose.s); // exponential: constant perceived zoom speed
    const slide = gsap.parseEase('power2.inOut');
    const moveEase = (p: number) => slide(Math.min(1, p / 0.7));

    gsap.set(h1, { transformOrigin: '0% 100%' });
    root.remove('zoom-pose'); // GSAP owns the h1 from here: the tween below sets the same pose in the same frame
    gsap.set([rest, ...floats], { opacity: 1 });
    if (strip) gsap.set(strip, { autoAlpha: 1 });
    gsap.set([...parts, ...(badge ? [badge] : [])], { opacity: 0, y: 36 });
    gsap.set(floats, { opacity: 0, x: () => innerWidth * 0.4 });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${dist()}`, pin: stage, scrub: true, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => root.toggle('zooming', self.progress < 1), onRefresh: (self) => root.toggle('zooming', self.progress < 1) },
    });
    const st = tl.scrollTrigger!;
    root.add('pin-ready'); // the pin's spacer now takes over the room the stylesheet reserved
    tl.fromTo(h1, { scale: () => { measure(); return pose.s; } }, { scale: 1, ease: zoomEase, duration: 1 }, 0)
      .fromTo(h1, { x: () => pose.x, y: () => pose.y }, { x: 0, y: 0, ease: moveEase, duration: 1 }, 0);
    // The strip stays until the real role line and button have arrived, then hands over to them.
    if (strip) tl.fromTo(strip, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0.56);
    const at = [0.66, 0.72, 0.78, 0.84];
    parts.forEach((el, i) => tl.to(el, { opacity: 1, y: 0, duration: 0.18 }, at[Math.min(i, at.length - 1)]));
    if (badge) tl.to(badge, { opacity: 1, y: 0, duration: 0.14 }, 0.86);
    floats.forEach((el, i) => tl.to(el, { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' }, 0.38 + i * 0.12));
    if (marks.length) tl.fromTo(marks, { '--hw': 0 }, { '--hw': 1, duration: 0.2, stagger: 0.06 }, 0.8);

    // Keyboard: a focus move into the hero controls while the zoom is unfinished jumps to its end, so nothing stays hidden.
    const finish = () => { if (st.progress < 1) { scrollTo({ top: st.end + 1, behavior: 'instant' }); ScrollTrigger.update(); } };
    const onFocus = (e: FocusEvent) => { if (rest.contains(e.target as Node)) finish(); };
    stage.addEventListener('focusin', onFocus);
    return () => { stage.removeEventListener('focusin', onFocus); root.remove('zooming'); };
  });
}

/** 9. Side rail: aria-current follows the section, the line fills between dots, the top bar follows page progress. */
function rail() {
  const dots = $$<HTMLAnchorElement>('.dots a');
  const fill = document.querySelector<HTMLElement>('.dots__fill');
  const prog = document.querySelector<HTMLElement>('.prog');
  const secs = SECTIONS.map((s) => document.getElementById(s.id));
  if (prog) {
    gsap.set(prog, { opacity: 1, scaleX: 0 });
    const set = gsap.quickSetter(prog, 'scaleX');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => set(self.progress) });
  }
  if (!dots.length) return;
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
  if (!fill) return;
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

/** 6. Key phrases gain weight and ink as they cross the middle (--k drives weight and colour; width is reserved in CSS). */
function boldKeys(main: HTMLElement) {
  $$('.m b', main).forEach((b) => {
    gsap.fromTo(b, { '--k': 0 }, { '--k': 1, ease: 'none', scrollTrigger: { trigger: b, start: 'top 82%', end: 'top 48%', scrub: true } });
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

/** 12. Each full-page capture scrolls inside its browser frame as the card passes (works on touch, no hover). */
function frames(main: HTMLElement) {
  const cards = $$('.stack .card', main);
  cards.forEach((card, i) => {
    const vp = card.querySelector<HTMLElement>('.vp');
    const img = vp?.querySelector<HTMLElement>('img');
    if (!vp || !img) return;
    const next = cards[i + 1];
    const sticky = matchMedia('(min-width: 901px)').matches;
    gsap.fromTo(img, { y: 0 }, {
      y: () => -Math.max(0, img.offsetHeight - vp.clientHeight), ease: 'none',
      scrollTrigger: {
        trigger: card, start: 'top bottom', invalidateOnRefresh: true, scrub: true,
        endTrigger: next && sticky ? next : card, end: next && sticky ? `top top+=${STICKY_TOP}` : sticky ? 'bottom 35%' : 'bottom top',
      },
    });
  });
}

/** 13. A line draws down the four steps and each number pops when the line reaches it. */
function processLine(main: HTMLElement) {
  const list = main.querySelector<HTMLElement>('.mt');
  const line = list?.querySelector<HTMLElement>('.mt__line');
  if (!list || !line) return;
  const tw = gsap.fromTo(line, { scaleY: 0 }, {
    scaleY: 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 72%', end: 'bottom 62%', scrub: true, invalidateOnRefresh: true },
  });
  const lineST = tw.scrollTrigger!;
  $$('.m .n', list).forEach((n) => {
    const at = () => {
      const step = n.closest<HTMLElement>('.m');
      const f = ((step?.offsetTop ?? 0) + n.offsetTop + n.offsetHeight / 2) / list.offsetHeight;
      return lineST.start + f * (lineST.end - lineST.start);
    };
    gsap.fromTo(n, { scale: 0.6 }, {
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
  const split = SplitText.create(h2, { type: 'words,chars', aria: 'auto', charsClass: 'tw-c' });
  const chars = split.chars as HTMLElement[];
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
