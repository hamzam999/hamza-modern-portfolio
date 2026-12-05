// Client enhancement for DeviceFrame, loaded as its own chunk after load and idle (never on the critical path).
// Plays the screen recording over the poster when asked (pointer on a desktop frame, Play button on the others; one at a time, paused off screen), swaps it for the live iframe on "Try it live", and runs the hover/focus/expand states.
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
  /** "Try it live" / "Show recording". */
  toggle: HTMLButtonElement | null;
  video: HTMLVideoElement | null;
  play: HTMLButtonElement | null;
}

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
  const items: Item[] = [...root.querySelectorAll<HTMLElement>('.dev')].map((el) => ({ el, url: el.dataset.live ?? null, ro: null, stage: null, skip: null, expand: null, toggle: null, video: null, play: null }));
  const cleanups: (() => void)[] = [];
  // The Skip button exists from the start (invisible until the iframe mounts, so nothing shifts).
  for (const it of items) {
    if (!it.url) continue;
    const skip = button('dev__skip', dv.skip);
    skip.addEventListener('click', () => (nextFocusable(it.el) ?? document.getElementById('main'))?.focus());
    const toggle = button('dev__try', dv.tryLive);
    toggle.addEventListener('click', () => setLive(it, !it.stage));
    it.el.querySelector('.dev__tools')?.prepend(toggle, skip);
    it.skip = skip;
    it.toggle = toggle;
    cleanups.push(() => skip.remove(), () => toggle.remove());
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
    if (it.toggle) it.toggle.textContent = dv.backToVideo;
  }

  function unmount(it: Item) {
    if (!it.stage) return;
    it.ro?.disconnect();
    it.stage.remove();
    it.skip?.classList.remove('on');
    it.stage = it.ro = null;
    it.el.classList.remove('is-live');
    if (it.toggle) it.toggle.textContent = dv.tryLive;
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
      // The device scales about the middle of its bottom edge (device.css), so the buttons under it stay under the pointer.
      const cy = el.offsetTop + el.offsetHeight - (el.offsetHeight * s) / 2;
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
    cleanups.push(() => b.remove());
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

  // Live site: only on request ("Try it live"); one live iframe at a time on the home page.
  function setLive(it: Item, on: boolean) {
    if (on) {
      if (opts.exclusive) for (const o of items) if (o !== it && o.stage) setLive(o, false);
      dropVideo(it);
      mount(it);
    } else {
      unmount(it);
    }
  }

  // Recordings start only when the visitor asks: a desktop frame plays while the pointer is on it (mouse devices), every other frame
  // (and a desktop frame on touch or with reduced motion) has a Play button. One recording plays at a time. A recording that ends
  // goes back to its poster. Nothing downloads before the first request (preload none).
  const withVideo = items.filter((i) => i.el.dataset.vmp4);
  const hoverOk = () => matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('reduced');
  let current: Item | null = null;

  function ensureVideo(it: Item) {
    if (it.video) return it.video;
    const screen = it.el.querySelector<HTMLElement>('.dev__screen')!;
    const v = document.createElement('video');
    v.muted = true;
    v.loop = false;
    v.playsInline = true;
    v.preload = 'none';
    v.className = 'dev__video';
    const label = it.el.dataset.vlabel ?? '';
    v.setAttribute('aria-label', label);
    v.title = label;
    const poster = screen.querySelector<HTMLImageElement>('img');
    if (poster) v.poster = poster.currentSrc || poster.src;
    for (const [src, type] of [[it.el.dataset.vwebm, 'video/webm; codecs="vp9"'], [it.el.dataset.vmp4, 'video/mp4']] as const) {
      if (!src) continue;
      const so = document.createElement('source');
      so.src = src;
      so.type = type;
      v.append(so);
    }
    const loading = (on: boolean) => it.el.classList.toggle('is-loading', on);
    v.addEventListener('waiting', () => loading(true));
    v.addEventListener('playing', () => { loading(false); v.classList.add('is-playing'); it.el.classList.add('is-playing'); syncPlay(it, true); });
    v.addEventListener('pause', () => { loading(false); if (!v.ended) { it.el.classList.remove('is-playing'); syncPlay(it, false); } });
    v.addEventListener('error', () => loading(false));
    v.addEventListener('ended', () => { loading(false); v.classList.remove('is-playing'); it.el.classList.remove('is-playing'); v.currentTime = 0; syncPlay(it, false); });
    const pic = poster?.closest('picture');
    if (pic) pic.after(v); else screen.prepend(v);
    it.video = v;
    return v;
  }
  function syncPlay(it: Item, playing: boolean) {
    const b = it.play;
    if (!b) return;
    b.setAttribute('aria-label', playing ? dv.pause : dv.play);
    b.setAttribute('aria-pressed', String(playing));
  }
  function play(it: Item) {
    if (it.stage) return;
    if (current && current !== it) pauseVideo(current);
    current = it;
    const v = ensureVideo(it);
    // The recording downloads on first request: show the loader until it plays.
    if (v.paused && !it.el.classList.contains('is-playing')) it.el.classList.add('is-loading');
    void v.play().catch(() => it.el.classList.remove('is-loading'));
  }
  function pauseVideo(it: Item) { it.video?.pause(); }
  function dropVideo(it: Item) {
    it.video?.pause();
    it.video?.remove();
    it.video = null;
    it.el.classList.remove('is-playing', 'is-loading');
    if (current === it) current = null;
  }

  for (const it of withVideo) {
    const screen = it.el.querySelector<HTMLElement>('.dev__screen');
    if (!screen) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dev__play';
    b.setAttribute('aria-label', dv.play);
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3.5v17l14-8.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>';
    b.addEventListener('click', (e) => { e.stopPropagation(); if (it.video && !it.video.paused) pauseVideo(it); else play(it); });
    screen.append(b);
    it.play = b;
    const spin = document.createElement('span');
    spin.className = 'dev__load';
    spin.setAttribute('role', 'status');
    spin.innerHTML = `<i aria-hidden="true"></i><span class="sr-only"></span>`;
    screen.append(spin);
    cleanups.push(() => spin.remove());
    const msg = spin.querySelector('.sr-only')!;
    new MutationObserver(() => { msg.textContent = it.el.classList.contains('is-loading') ? dv.loading : ''; }).observe(it.el, { attributes: true, attributeFilter: ['class'] });
    const enter = () => { if (hoverOk() && !it.stage) play(it); };
    const leave = () => { if (hoverOk()) pauseVideo(it); };
    screen.addEventListener('pointerenter', enter);
    screen.addEventListener('pointerleave', leave);
    cleanups.push(() => { screen.removeEventListener('pointerenter', enter); screen.removeEventListener('pointerleave', leave); b.remove(); });
  }
  const onHide = () => { if (document.hidden && current) pauseVideo(current); };
  document.addEventListener('visibilitychange', onHide);
  // A frame scrolled out of view stops.
  const io = new IntersectionObserver((entries) => { for (const e of entries) if (!e.isIntersecting) { const it = withVideo.find((i) => i.el === e.target); if (it) pauseVideo(it); } }, { threshold: 0 });
  withVideo.forEach((i) => io.observe(i.el));
  cleanups.push(() => { io.disconnect(); document.removeEventListener('visibilitychange', onHide); withVideo.forEach(dropVideo); items.forEach(unmount); });

  return () => { cleanups.forEach((c) => c()); items.forEach((i) => i.el.classList.remove('is-focused')); };
}
