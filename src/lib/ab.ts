/**
 * A/B measurement for variant B (docs/AB_TESTING.md). Lazy chunk: analytics.ts imports it only after consent.
 * Pushes to the GTM dataLayer, never before consent and never anything personal: no email, no URL, no text, only the
 * event name, `ab_variant`, `page_locale` and (for project opens) the public project slug.
 * The click/scroll/time listeners are delegated, so components need no tracking code; the few special cases use `data-ab`.
 */
import { splitPath } from '@/i18n/locales';

export const AB_VARIANT = 'b';
export const COOKIE = 'ab_variant';

export type AbEventName =
  | 'ab_assignment'
  | 'cta_start_project'
  | 'cta_hire_me'
  | 'email_copy'
  | 'email_click'
  | 'linkedin_click'
  | 'project_open'
  | 'ab_switch'
  | 'scroll_75'
  | 'time_60s';

export type AbSource = 'router' | 'override' | 'direct' | 'mismatch';

export interface AbEvent {
  event: AbEventName;
  ab_variant: typeof AB_VARIANT;
  page_locale: string;
  project_slug?: string;
  ab_source?: AbSource;
  /** `ab_switch` only: the variant the visitor leaves and the one they asked for. */
  ab_from?: typeof AB_VARIANT;
  ab_to?: 'a';
}

/** What the classifier needs to know about a clicked element (plain data, so it is testable without a DOM). */
export interface ClickTarget {
  /** Value of `data-ab`, an explicit event name. */
  ab?: string | null;
  href?: string | null;
  isCopyButton?: boolean;
  isHire?: boolean;
}

const NAMES: readonly AbEventName[] = ['cta_start_project', 'cta_hire_me', 'email_copy', 'email_click', 'linkedin_click', 'project_open', 'ab_switch'];
const PROJECT = /^\/projects\/([a-z0-9][a-z0-9-]*)\/?$/i;

/** Maps a clicked element to a conversion event name (and project slug), or null. */
export function classifyClick(t: ClickTarget, origin = 'https://x.invalid'): { event: AbEventName; project_slug?: string } | null {
  const explicit = NAMES.find((n) => n === t.ab);
  if (explicit) return { event: explicit };
  if (t.isCopyButton) return { event: 'email_copy' };
  if (t.isHire) return { event: 'cta_hire_me' };
  const href = t.href?.trim();
  if (!href) return null;
  if (/^mailto:/i.test(href)) return { event: 'email_click' };
  let u: URL;
  try {
    u = new URL(href, origin);
  } catch {
    return null;
  }
  if (/(^|\.)linkedin\.com$/i.test(u.hostname)) return { event: 'linkedin_click' };
  if (u.origin === new URL(origin).origin) {
    const m = PROJECT.exec(splitPath(u.pathname).path);
    if (m?.[1]) return { event: 'project_open', project_slug: m[1].toLowerCase() };
  }
  return null;
}

/** Variant source for the assignment event. Cookie absent means the visitor did not come through the router. */
export function abSource(cookie: string | null, search: string): AbSource {
  if (/^\?(?:.*&)?variant=[ab](?:&|$)/i.test(search)) return 'override';
  if (cookie === AB_VARIANT) return 'router';
  if (cookie === 'a') return 'mismatch';
  return 'direct';
}

export const readAbCookie = (cookieString: string): string | null => {
  const m = /(?:^|;\s*)ab_variant=([ab])(?:;|$)/.exec(cookieString);
  return m?.[1] ?? null;
};

export interface AbDeps {
  push: (e: AbEvent) => void;
  /** Consent check, evaluated on every push: a later "reject" stops everything. */
  allowed: () => boolean;
  cookie: () => string;
  search: () => string;
  pathname: () => string;
  /** Once-per-session guard. */
  seen: (key: string) => boolean;
  mark: (key: string) => void;
}

/** Builds the tracker. Nothing is queued: an event that is not allowed right now is dropped. */
export function createAb(deps: AbDeps) {
  const base = (event: AbEventName): AbEvent => ({ event, ab_variant: AB_VARIANT, page_locale: splitPath(deps.pathname()).locale });
  const emit = (e: AbEvent) => {
    if (deps.allowed()) deps.push(e);
  };
  const once = (key: string, make: () => AbEvent) => {
    if (!deps.allowed() || deps.seen(key)) return;
    deps.mark(key);
    deps.push(make());
  };
  return {
    assignment() {
      once('assignment', () => ({ ...base('ab_assignment'), ab_source: abSource(readAbCookie(deps.cookie()), deps.search()) }));
    },
    click(t: ClickTarget, origin?: string) {
      const c = classifyClick(t, origin);
      if (c) emit({ ...base(c.event), ...(c.project_slug ? { project_slug: c.project_slug } : {}), ...(c.event === 'ab_switch' ? { ab_from: AB_VARIANT, ab_to: 'a' as const } : {}) });
    },
    scroll75() {
      once('scroll_75', () => base('scroll_75'));
    },
    time60() {
      once('time_60s', () => base('time_60s'));
    },
  };
}

/** Fraction of the document that has scrolled into view (bottom edge of the viewport over the page height). */
export const scrolledFraction = (scrollY: number, viewport: number, docHeight: number): number => (docHeight <= 0 ? 0 : (scrollY + viewport) / docHeight);

let started = false;

/** Browser wiring. Idempotent, SSR-safe (does nothing without a window). */
export function startAb(allowed: () => boolean): void {
  if (started || typeof window === 'undefined' || !allowed()) return;
  started = true;
  const store = (fn: (s: Storage) => void) => {
    try {
      fn(window.sessionStorage);
    } catch {
      /* storage blocked: the guard falls back to this page load */
    }
  };
  const memory = new Set<string>();
  const ab = createAb({
    push: (e) => {
      (window.dataLayer = window.dataLayer || []).push(e);
    },
    allowed,
    cookie: () => document.cookie,
    search: () => location.search,
    pathname: () => location.pathname,
    seen: (k) => {
      let hit = memory.has(k);
      store((s) => { hit = hit || s.getItem(`ab:${k}`) === '1'; });
      return hit;
    },
    mark: (k) => {
      memory.add(k);
      store((s) => s.setItem(`ab:${k}`, '1'));
    },
  });

  ab.assignment();

  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element | null)?.closest?.('a[href], button, [data-ab]') as HTMLElement | null;
      if (!el) return;
      ab.click({
        ab: el.dataset.ab,
        href: el instanceof HTMLAnchorElement ? el.getAttribute('href') : null,
        isCopyButton: el.matches('.mailrow .copy'),
        isHire: el.matches('a.hire'),
      }, location.origin);
    },
    { capture: true },
  );

  // scroll_75: one passive listener, checked once per frame, removed after it fires.
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (scrolledFraction(window.scrollY, window.innerHeight, document.documentElement.scrollHeight) >= 0.75) {
        ab.scroll75();
        window.removeEventListener('scroll', onScroll);
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // time_60s: 60 seconds with the tab visible.
  let visibleSeconds = 0;
  const timer = window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (++visibleSeconds >= 60) {
      window.clearInterval(timer);
      ab.time60();
    }
  }, 1000);
}

/** Clarity custom tag. `clarity` is the already initialised package default export. */
export function tagClarity(clarity: { setTag: (key: string, value: string) => void }): void {
  clarity.setTag('ab_variant', AB_VARIANT);
}
