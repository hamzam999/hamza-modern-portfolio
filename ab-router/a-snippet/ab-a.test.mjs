import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const code = readFileSync(new URL('./ab-a.js', import.meta.url), 'utf8');

function run(consent, href = 'https://site.example/de/') {
  const listeners = {};
  const url = new URL(href);
  const store = new Map(consent ? [['consent:v1', consent]] : []);
  const win = {
    localStorage: { getItem: (k) => store.get(k) ?? null },
    scrollY: 0,
    innerHeight: 900,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const session = new Map();
  const ctx = {
    window: win,
    location: url,
    sessionStorage: { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, v) },
    document: {
      cookie: 'ab_variant=a',
      visibilityState: 'visible',
      documentElement: { scrollHeight: 3000 },
      addEventListener: (t, fn) => (listeners[t] = fn),
    },
    URL,
    requestAnimationFrame: (f) => f(),
    setInterval: () => 1,
    clearInterval: () => {},
  };
  win.window = win;
  vm.runInNewContext(code, Object.assign(ctx, { window: win }));
  return { win, click: (el) => listeners.click?.({ target: { closest: () => el } }) };
}

const link = (href) => ({ getAttribute: (n) => (n === 'href' ? href : null), matches: () => false });

describe('ab-a.js', () => {
  it('consent granted: assignment once with ab_variant a, then click events', () => {
    const { win, click } = run('granted');
    expect(win.dataLayer).toEqual([{ event: 'ab_assignment', ab_variant: 'a', page_locale: 'de', ab_source: 'router' }]);
    click(link('mailto:x@y.z'));
    click(link('/de/projects/navig'));
    click(link('https://www.linkedin.com/in/x'));
    expect(win.dataLayer.slice(1)).toEqual([
      { event: 'email_click', ab_variant: 'a', page_locale: 'de' },
      { event: 'project_open', ab_variant: 'a', page_locale: 'de', project_slug: 'navig' },
      { event: 'linkedin_click', ab_variant: 'a', page_locale: 'de' },
    ]);
  });
  it('no consent: nothing pushed', () => {
    const { win, click } = run(null);
    click(link('mailto:x@y.z'));
    expect(win.dataLayer).toBeUndefined();
    const denied = run('denied');
    expect(denied.win.dataLayer).toBeUndefined();
  });
});
