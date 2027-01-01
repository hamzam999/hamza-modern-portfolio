// Page transitions (DESIGN 11.2 and 11.3). One setTransition: the playhead wipe for ordinary links and the
// shared element (a ghost of the clicked image grows into the case hero) for bars, work rows and the next bar.
import { gsap } from 'gsap';
import { ease, setTransition } from '@/engine';
import { splitPath } from '@/i18n/locales';
import { fmt } from '@/i18n/locales';
import { packOr } from '@/i18n/packs';

type Pending = { x: number; y: number; source: HTMLElement | null; path: string; title: string };
let pending: Pending | null = null;
let origin: 'left' | 'right' = 'left';
let ghost: HTMLElement | null = null;
let clickedAt = 0;

const CASE = /^\/(?:(?:ar|de|es|fr)\/)?projects\/[^/]+\/?$/;
const pretty = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

/** The destination page name only, whole: the label never shows a path or a cut-off fragment. */
function stackLabel(p: Pending | null): string {
  const { locale, path } = splitPath(p?.path ?? location.pathname);
  const c = packOr(locale).t.ui.curtain;
  if (path === '/') return c.home;
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'projects') return parts[1] ? p?.title || pretty(parts[1]) : c.work;
  if (parts[0] === 'arcade') return c.arcade;
  return pretty(parts[parts.length - 1] ?? 'Home');
}

function record(e: MouseEvent) {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a) { pending = null; return; }
  const url = new URL(a.href, location.href);
  let { clientX: x, clientY: y } = e;
  if (!x && !y) { const r = a.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  const aria = a.getAttribute('aria-label');
  const title = a.dataset.title || a.querySelector<HTMLElement>('.bar__title, .work-row__title, [data-title]')?.textContent?.trim() || (aria ? aria.split(',')[0]!.trim() : '');
  pending = { x, y, source: a.querySelector<HTMLElement>('[data-flip-src]'), path: url.pathname, title };
  // Warm the sharp image the ghost will use.
  const src = pending.source?.dataset.flipImg;
  if (src && e.type === 'pointerdown') new Image().src = src;
}

/** Where the case hero sits (contract with case.css `.case__fig`): left column on wide screens, full width on small ones. */
function heroRect() {
  const root = document.documentElement;
  const header = parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 64;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;padding-left:var(--gutter)';
  root.appendChild(probe);
  const gutter = parseFloat(getComputedStyle(probe).paddingLeft) || 24;
  probe.remove();
  const w = root.clientWidth;
  const inner = Math.min(w, 1600) - 2 * gutter;
  const wide = innerWidth >= 1024;
  const width = wide ? (inner * 7) / 12 - gutter * (5 / 12) : inner;
  return { left: (w - Math.min(w, 1600)) / 2 + gutter, top: header + 80, width, height: width * 0.625 };
}

function makeGhost(src: HTMLElement): HTMLElement | null {
  const r = src.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  let el: HTMLElement;
  const url = src.dataset.flipImg;
  if (url) {
    const img = new Image();
    img.src = url;
    img.alt = '';
    const [fx = '50%', fy = '50%'] = (src.dataset.focal || '50% 50%').split(' ');
    img.style.objectPosition = `${fx} ${fy}`;
    el = img;
  } else {
    const tc = src.querySelector<HTMLElement>('.type-cover');
    if (!tc) return null;
    el = tc.cloneNode(true) as HTMLElement;
    el.style.aspectRatio = 'auto';
  }
  el.classList.add('flip-ghost');
  Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  return el;
}

const parts = (c: HTMLElement) => ({
  panel: c.querySelector<HTMLElement>('.curtain__panel')!,
  label: c.querySelector<HTMLElement>('.curtain__label')!,
  ms: c.querySelector<HTMLElement>('.curtain__ms'),
});

function leave(c: HTMLElement) {
  const { panel, label } = parts(c);
  const p = pending;
  clickedAt = performance.now();
  gsap.killTweensOf([panel, label]);
  const g = p && CASE.test(p.path) && p.source ? makeGhost(p.source) : null;
  if (g && p) {
    ghost = g;
    c.classList.add('is-flip');
    c.appendChild(g);
    label.textContent = '';
    gsap.set(panel, { scaleX: 1, transformOrigin: 'left center', autoAlpha: 0 });
    const t = heroRect();
    const tl = gsap.timeline().set(c, { autoAlpha: 1 });
    tl.to(panel, { autoAlpha: 1, duration: 0.5, ease: 'none' }, 0)
      .to(g, { left: t.left, top: t.top, width: t.width, height: t.height, duration: 0.9, ease: ease.inOut }, 0);
    return tl;
  }
  origin = (p?.x ?? innerWidth) < innerWidth / 2 ? 'left' : 'right';
  label.textContent = stackLabel(p);
  gsap.set(panel, { scaleX: 0, transformOrigin: `${origin} center`, autoAlpha: 1 });
  gsap.set(label, { clipPath: 'none', autoAlpha: 0 });
  // The label fades in whole once the panel has covered the screen, so it is never cut.
  return gsap.timeline().set(c, { autoAlpha: 1 })
    .to(panel, { scaleX: 1, duration: 0.8, ease: ease.inOut }, 0)
    .to(label, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 0.62);
}

async function enter(c: HTMLElement) {
  const { panel, label, ms } = parts(c);
  const reset = () => {
    if (ms) { ms.textContent = ''; gsap.set(ms, { clearProps: 'all' }); }
    ghost?.remove(); ghost = null;
    c.classList.remove('is-flip');
    gsap.set([panel, label], { clearProps: 'all' });
    label.textContent = '';
    gsap.set(c, { autoAlpha: 0 });
    pending = null;
    clickedAt = 0;
  };
  if (ghost) {
    // The case hero is already at the ghost's rect; wait for its image, then fade the ghost out.
    const hero = document.querySelector<HTMLImageElement>('.case-hero img');
    if (hero && !hero.complete) await Promise.race([hero.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
    return gsap.timeline()
      .to(ghost, { autoAlpha: 0, duration: 0.3, delay: 0.1, ease: 'none' })
      .to(panel, { autoAlpha: 0, duration: 0.2, ease: 'none' }, 0)
      .add(reset);
  }
  const flip = origin === 'left' ? 'right' : 'left';
  gsap.set(panel, { transformOrigin: `${flip} center` });
  // The page is mounted: the real time since the click (leave wipe plus route load) is shown on the label for a beat, in the 16.7 ms frame-budget idiom.
  const took = clickedAt ? Math.round(performance.now() - clickedAt) : 0;
  const hold = ms && took > 0 ? 0.3 : 0;
  if (ms && hold) { ms.textContent = fmt(packOr(splitPath(location.pathname).locale).t.ui.curtain.ready, { ms: took }); gsap.set(ms, { autoAlpha: 1 }); }
  return gsap.timeline()
    .to(label, { autoAlpha: 0, duration: 0.2, ease: 'none' }, hold)
    .to(ms ?? label, { autoAlpha: 0, duration: 0.2, ease: 'none' }, hold)
    .to(panel, { scaleX: 0, duration: 0.8, ease: ease.inOut }, hold + 0.1)
    .add(reset);
}

export function initTransition() {
  document.addEventListener('pointerdown', record, true);
  document.addEventListener('click', record, true);
  setTransition({ leave, enter });
}
