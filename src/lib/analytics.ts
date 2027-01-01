/**
 * Analytics, production only and only after the visitor accepts (Google Tag Manager + Microsoft Clarity).
 * Nothing loads, and no cookie is set, until `grantConsent()` runs. A rejection is remembered and nothing loads.
 * Dev, tests and the e2e build (mode 'e2e') never load or show anything.
 * IDs come from VITE_GTM_ID and VITE_CLARITY_ID (see .env.example). A missing ID turns that tool off; with neither set,
 * the banner is not shown either.
 */
const GTM_ID = import.meta.env.VITE_GTM_ID?.trim();
const CLARITY_ID = import.meta.env.VITE_CLARITY_ID?.trim();

const KEY = 'consent:v1';
export type Consent = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** True only in the real production build, in a browser, with at least one ID configured. */
export const analyticsEnabled = (): boolean =>
  typeof window !== 'undefined' && import.meta.env.MODE === 'production' && Boolean(GTM_ID || CLARITY_ID);

export function readConsent(): Consent | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

function writeConsent(v: Consent) {
  try {
    window.localStorage.setItem(KEY, v);
  } catch {
    /* storage blocked: the choice just won't persist */
  }
}

let loaded = false;

function gtag(..._args: unknown[]) {
  // GTM reads the `arguments` object itself, so push `arguments`, not an array.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer = window.dataLayer || []).push(arguments);
}

function loadAnalytics() {
  if (loaded || !analyticsEnabled()) return;
  loaded = true;

  if (GTM_ID) {
    // Consent Mode v2: default denied, then update to granted, so the container's tags respect the choice.
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
    document.head.appendChild(s);
  }

  if (CLARITY_ID) {
    // Clarity's official npm package, loaded on demand so it stays out of the main bundle.
    void import('@microsoft/clarity').then(({ default: Clarity }) => {
      Clarity.init(CLARITY_ID);
      Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'granted' });
      void import('./ab').then((m) => m.tagClarity(Clarity));
    });
  }
}

/**
 * A/B events (src/lib/ab.ts, lazy chunk) go to the dataLayer only while consent is "granted" and GTM is configured
 * (the e2e build counts as configured so tests can read the dataLayer; it never loads GTM itself).
 */
const abAllowed = (): boolean =>
  typeof window !== 'undefined' && readConsent() === 'granted' && ((analyticsEnabled() && Boolean(GTM_ID)) || import.meta.env.VITE_TEST_HOOKS === 'true');

/** Starts the A/B listeners once, after consent. Safe to call any time; does nothing without consent. */
export function startAbTracking() {
  if (abAllowed()) void import('./ab').then((m) => m.startAb(abAllowed));
}

/** Call once on mount: restores an earlier "accept". */
export function initAnalytics() {
  if (analyticsEnabled() && readConsent() === 'granted') loadAnalytics();
  startAbTracking();
}

export function grantConsent() {
  writeConsent('granted');
  loadAnalytics();
  startAbTracking();
}

export function denyConsent() {
  writeConsent('denied');
}
