// Client enhancement for DeviceFrame, loaded as its own chunk after load and idle (never on the critical path).
// Mounts the live iframe when a frame is in view, scales it with CSS, and runs the hover/focus/expand states.
// No GSAP here: scaling lives on plain wrappers, so nothing fights the page's scroll animations.
import { fmt, } from '@/i18n/locales';
import { activeLocale, packOr } from '@/i18n/packs';

const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups'; // never allow-top-navigation
const FOCUS_SCALE = 1.6;
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface Opts {
  /** Home: one live iframe at a time; the others fall back to their poster. */
  exclusive?: boolean;
}

interface Item {
  el: HTMLElement;
  url: string | null;
  ro: ResizeObserver | null;
  stage: HTMLElement | null;
  skip: HTMLButtonElement | null;
  expand: HTMLButtonElement | null;
}

const idle = (fn: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
const shown = (el: HTMLElement) => el.getClientRects().length > 0;

function button(cls: string, text: string, label?: string) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `dev__btn ${cls}`;
  b.textContent = text;
  if (label) b.setAttribute('aria-label', label);
  return b;
}

/** First focusable element after `el` in document order that is not inside it. */
function nextFocusable(el: HTMLElement): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
  return all.find((n) => !el.contains(n) && el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING && shown(n)) ?? null;
}

export function enhance(root: ParentNode, opts: Opts = {}): () => void {
  // The e2e build keeps real sites out of every spec except the ones that opt in (and mock the target).
  if (import.meta.env.VITE_TEST_HOOKS === 'true' && !(window as unknown as { __enableLive?: boolean }).__enableLive) return () => {};

  const dv = packOr(activeLocale(location.pathname)).t.device;
  const kindName = (k?: string) => (k && k in dv ? (dv as unknown as Record<string, string>)[k]!.toLowerCase() : (k ?? ''));
  const items: Item[] = [...root.querySelectorAll<HTMLElement>('.dev')].map((el) => ({ el, url: el.dataset.live ?? null, ro: null, stage: null, skip: null, expand: null }));
  const cleanups: (() => void)[] = [];
  // The Skip button exists from the start (invisible until the iframe mounts, so nothing shifts).
  for (const it of items) {
    if (!it.url) continue;
    const skip = button('dev__skip', dv.skip);
    skip.addEventListener('click', () => (nextFocusable(it.el) ?? document.getElementById('main'))?.focus());
    it.el.querySelector('.dev__tools')?.prepend(skip);
    it.skip = skip;
    cleanups.push(() => skip.remove());
  }
  let focused: Item | null = null;

  const setScale = (it: Item) => {
    const screen = it.el.querySelector<HTMLElement>('.dev__screen');
    if (screen) it.el.style.setProperty('--s', String(screen.clientWidth / Number(it.el.dataset.w)));
  };

  function mount(it: Item) {
    if (it.stage || !it.url) return;
    const screen = it.el.querySelector<HTMLElement>('.dev__screen')!;
    const stage = document.createElement('div');
    stage.className = 'dev__stage';
    const f = document.createElement('iframe');
    f.src = it.url;
    f.title = it.el.dataset.title ?? dv.iframeTitle;
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer';
    f.setAttribute('sandbox', SANDBOX);
    f.tabIndex = 0;
    f.addEventListener('load', () => it.el.classList.add('is-live'), { once: true });
    stage.append(f);
    screen.append(stage);
    it.stage = stage;
    setScale(it);
    it.ro = new ResizeObserver(() => setScale(it));
    it.ro.observe(screen);
    it.skip?.classList.add('on');
  }

  function unmount(it: Item) {
    if (!it.stage) return;
    it.ro?.disconnect();
    it.stage.remove();
    it.skip?.classList.remove('on');
    it.stage = it.ro = null;
    it.el.classList.remove('is-live');
  }

  // Expand and Close, one button; hidden by CSS on small screens.
  function setFocused(it: Item | null) {
    const prev = focused;
    if (prev && prev !== it) applyFocus(prev, false);
    focused = it;
    if (it) applyFocus(it, true);
    (it ?? prev)?.el.closest('.live__row')?.classList.toggle('has-focus', !!it);
  }
  function applyFocus(it: Item, on: boolean) {
    const el = it.el;
    if (on) {
      const row = el.offsetParent as HTMLElement;
      // About 1.6, but never taller or wider than the row: the focused device stays inside it and covers no text.
      const s = Math.min(FOCUS_SCALE, (row.clientWidth - 16) / el.offsetWidth, (row.clientHeight - 16) / el.offsetHeight);
      const cx = el.offsetLeft + el.offsetWidth / 2;
      const cy = el.offsetTop + el.offsetHeight / 2;
      const half = (el.offsetHeight * s) / 2;
      const ty = Math.min(Math.max(row.clientHeight / 2, half + 8), row.clientHeight - half - 8);
      el.style.setProperty('--fx', `${row.clientWidth / 2 - cx}px`);
      el.style.setProperty('--fy', `${ty - cy}px`);
      el.style.setProperty('--fs', String(s));
    }
    el.classList.toggle('is-focused', on);
    if (it.expand) {
      it.expand.textContent = on ? dv.close : dv.expand;
      it.expand.setAttribute('aria-label', fmt(on ? dv.closeLabel : dv.expandLabel, { kind: kindName(el.dataset.dev) }));
      it.expand.setAttribute('aria-pressed', String(on));
    }
  }

  for (const it of items) {
    if (!it.el.hasAttribute('data-expand')) continue;
    const b = button('dev__expand', dv.expand, fmt(dv.expandLabel, { kind: kindName(it.el.dataset.dev) }));
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => setFocused(focused === it ? null : it));
    it.el.querySelector('.dev__tools')?.append(b);
    it.expand = b;
    // Clicking the device (frame or browser bar, not the screen) toggles too.
    const body = it.el.querySelector('.dev__body');
    const onBody = (e: Event) => { if (!(e.target as HTMLElement).closest('button, a, .dev__screen')) b.click(); };
    body?.addEventListener('click', onBody);
    cleanups.push(() => body?.removeEventListener('click', onBody), () => b.remove());
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (focused) { const b = focused.expand; setFocused(null); b?.focus(); return; }
    const it = items.find((x) => x.skip && x.el.contains(document.activeElement));
    if (it) { e.preventDefault(); it.skip?.click(); }
  };
  const onResize = () => { if (focused) setFocused(null); };
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  cleanups.push(() => document.removeEventListener('keydown', onKey), () => window.removeEventListener('resize', onResize));

  // Mounting: only frames in view, only when idle.
  const live = items.filter((i) => i.url);
  const visible = new Set<Item>();
  let timer = 0;
  const pick = () => {
    if (document.hidden) return;
    const cands = live.filter((i) => visible.has(i) && shown(i.el));
    if (!opts.exclusive) { cands.forEach(mount); return; }
    const mid = innerHeight / 2;
    const rects = cands.map((i) => ({ i, r: i.el.getBoundingClientRect() }));
    const hit = rects.filter(({ r }) => r.top <= mid && r.bottom >= mid).pop() ?? rects.sort((a, b) => Math.abs(a.r.top + a.r.height / 2 - mid) - Math.abs(b.r.top + b.r.height / 2 - mid))[0];
    for (const i of live) if (i !== hit?.i) unmount(i);
    if (hit) mount(hit.i);
  };
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(() => idle(pick), 180); };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const it = live.find((i) => i.el === e.target)!;
      if (e.isIntersecting) visible.add(it); else visible.delete(it);
    }
    soon();
  }, { threshold: [0, 0.2] });
  live.forEach((i) => io.observe(i.el));
  if (opts.exclusive) addEventListener('scroll', soon, { passive: true });
  document.addEventListener('visibilitychange', soon);
  cleanups.push(() => { io.disconnect(); clearTimeout(timer); removeEventListener('scroll', soon); document.removeEventListener('visibilitychange', soon); live.forEach(unmount); });

  return () => { cleanups.forEach((c) => c()); items.forEach((i) => i.el.classList.remove('is-focused')); };
}
