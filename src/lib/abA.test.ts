import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** Variant A measurement script (public/ab-a.js), run in a sandbox with a fake window, document and storage. */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const code = readFileSync(path.join(root, 'public/ab-a.js'), 'utf8');

type Fake = { getAttribute: (n: string) => string | null; matches: (sel: string) => boolean };
type Win = { dataLayer?: unknown[]; [k: string]: unknown };

function run(consent: string | null, href = 'https://site.example/de/') {
  const listeners: Record<string, (e: unknown) => void> = {};
  const store = new Map<string, string>(consent ? [['consent:v1', consent]] : []);
  const session = new Map<string, string>();
  const win: Win = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null },
    scrollY: 0,
    innerHeight: 900,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  win.window = win;
  const ctx = {
    window: win,
    location: new URL(href),
    sessionStorage: { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => session.set(k, v) },
    document: {
      cookie: 'ab_variant=a',
      visibilityState: 'visible',
      documentElement: { scrollHeight: 3000 },
      addEventListener: (t: string, fn: (e: unknown) => void) => (listeners[t] = fn),
    },
    URL,
    requestAnimationFrame: (f: () => void) => f(),
    setInterval: () => 1,
    clearInterval: () => {},
  };
  vm.runInNewContext(code, ctx);
  return { win, click: (el: Fake) => listeners.click?.({ target: { closest: () => el } }) };
}

const link = (href: string): Fake => ({ getAttribute: (n) => (n === 'href' ? href : null), matches: () => false });
const tagged = (ab: string, href: string | null = null): Fake => ({
  getAttribute: (n) => (n === 'data-ab' ? ab : n === 'href' ? href : null),
  matches: () => false,
});

describe('public/ab-a.js (variant A measurement)', () => {
  it('with consent: one assignment with ab_variant a, then link events', () => {
    const { win, click } = run('granted');
    expect(win.dataLayer).toEqual([{ event: 'ab_assignment', ab_variant: 'a', page_locale: 'de', ab_source: 'router' }]);
    click(link('mailto:x@y.z'));
    click(link('/de/projects/navig'));
    click(link('https://www.linkedin.com/in/x'));
    expect(win.dataLayer?.slice(1)).toEqual([
      { event: 'email_click', ab_variant: 'a', page_locale: 'de' },
      { event: 'project_open', ab_variant: 'a', page_locale: 'de', project_slug: 'navig' },
      { event: 'linkedin_click', ab_variant: 'a', page_locale: 'de' },
    ]);
  });

  it('data-ab buttons (Hire me, Copy email) send their event, even with a hash href', () => {
    const { win, click } = run('granted', 'https://site.example/');
    click(tagged('cta_hire_me', '#level-contact'));
    click(tagged('email_copy'));
    expect(win.dataLayer?.slice(1)).toEqual([
      { event: 'cta_hire_me', ab_variant: 'a', page_locale: 'en' },
      { event: 'email_copy', ab_variant: 'a', page_locale: 'en' },
    ]);
  });

  it('without consent or after a rejection: nothing is pushed', () => {
    const none = run(null);
    none.click(link('mailto:x@y.z'));
    expect(none.win.dataLayer).toBeUndefined();
    expect(run('denied').win.dataLayer).toBeUndefined();
  });
});

describe('index.html loader', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  it('requests /ab-a.js only when the build sets VITE_AB_SWITCH=1', () => {
    expect(html).toContain("if ('%VITE_AB_SWITCH%' !== '1') return;");
    expect(html).toContain("s.src = '/ab-a.js';");
  });
});
