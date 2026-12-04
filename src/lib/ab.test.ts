import { describe, expect, it } from 'vitest';
import { abSource, classifyClick, createAb, readAbCookie, scrolledFraction, tagClarity, type AbEvent } from './ab';

function harness(opts: { allowed?: boolean; cookie?: string; search?: string; pathname?: string } = {}) {
  const pushed: AbEvent[] = [];
  const marks = new Set<string>();
  const state = { allowed: opts.allowed ?? true };
  const ab = createAb({
    push: (e) => pushed.push(e),
    allowed: () => state.allowed,
    cookie: () => opts.cookie ?? '',
    search: () => opts.search ?? '',
    pathname: () => opts.pathname ?? '/',
    seen: (k) => marks.has(k),
    mark: (k) => marks.add(k),
  });
  return { ab, pushed, state };
}

describe('classifyClick', () => {
  const origin = 'https://site.example';
  it('maps links and buttons to the spec names', () => {
    expect(classifyClick({ href: 'mailto:a@b.c?subject=x' }, origin)).toEqual({ event: 'email_click' });
    expect(classifyClick({ href: 'https://www.linkedin.com/in/someone' }, origin)).toEqual({ event: 'linkedin_click' });
    expect(classifyClick({ isCopyButton: true }, origin)).toEqual({ event: 'email_copy' });
    expect(classifyClick({ isHire: true, href: '/#contact' }, origin)).toEqual({ event: 'cta_hire_me' });
    expect(classifyClick({ ab: 'cta_start_project', href: '#contact' }, origin)).toEqual({ event: 'cta_start_project' });
  });
  it('project_open carries the slug, also under a language prefix', () => {
    expect(classifyClick({ href: '/projects/navig' }, origin)).toEqual({ event: 'project_open', project_slug: 'navig' });
    expect(classifyClick({ href: '/de/projects/unified-trading-crm' }, origin)).toEqual({ event: 'project_open', project_slug: 'unified-trading-crm' });
    expect(classifyClick({ href: 'https://site.example/ar/projects/gesim/' }, origin)).toEqual({ event: 'project_open', project_slug: 'gesim' });
  });
  it('ignores everything else', () => {
    for (const href of ['/projects', '/arcade', '#work', 'https://github.com/x', 'https://other.example/projects/navig', 'notaurl:::', '', null]) {
      expect(classifyClick({ href }, origin)).toBeNull();
    }
    expect(classifyClick({ ab: 'nonsense' }, origin)).toBeNull();
    expect(classifyClick({ href: 'https://notlinkedin.com/x' }, origin)).toBeNull();
  });
});

describe('ab_assignment', () => {
  it('pushes once with ab_variant b and the source', () => {
    const { ab, pushed } = harness({ cookie: 'x=1; ab_variant=b', pathname: '/de/projects' });
    ab.assignment();
    ab.assignment();
    expect(pushed).toEqual([{ event: 'ab_assignment', ab_variant: 'b', page_locale: 'de', ab_source: 'router' }]);
  });
  it('source: direct without a cookie, override with ?variant=, mismatch when the cookie says a', () => {
    expect(abSource(null, '')).toBe('direct');
    expect(abSource(null, '?variant=b')).toBe('override');
    expect(abSource('b', '?x=1&variant=b')).toBe('override');
    expect(abSource('a', '')).toBe('mismatch');
    expect(abSource('b', '')).toBe('router');
    expect(readAbCookie('ab_variant=zzz')).toBeNull();
    expect(readAbCookie('foo=1;ab_variant=a')).toBe('a');
  });
});

describe('events', () => {
  it('carry ab_variant and page_locale, and no other personal data', () => {
    const { ab, pushed } = harness({ pathname: '/fr/projects/navig' });
    ab.click({ href: '/fr/projects/navig' }, 'https://site.example');
    ab.click({ href: 'mailto:private@person.example' });
    expect(pushed).toEqual([
      { event: 'project_open', ab_variant: 'b', page_locale: 'fr', project_slug: 'navig' },
      { event: 'email_click', ab_variant: 'b', page_locale: 'fr' },
    ]);
    expect(JSON.stringify(pushed)).not.toContain('private@person');
  });
  it('scroll_75 and time_60s fire once per session', () => {
    const { ab, pushed } = harness();
    ab.scroll75(); ab.scroll75(); ab.time60(); ab.time60();
    expect(pushed.map((e) => e.event)).toEqual(['scroll_75', 'time_60s']);
  });
  it('scroll fraction', () => {
    expect(scrolledFraction(1500, 900, 3200)).toBeCloseTo(0.75);
    expect(scrolledFraction(0, 900, 0)).toBe(0);
  });
});

describe('consent gating', () => {
  it('pushes nothing and queues nothing while consent is missing', () => {
    const { ab, pushed, state } = harness({ allowed: false });
    ab.assignment(); ab.scroll75(); ab.time60(); ab.click({ href: 'mailto:a@b.c' });
    expect(pushed).toEqual([]);
    state.allowed = true; // consent granted later: dropped events do not come back
    expect(pushed).toEqual([]);
    ab.assignment();
    expect(pushed).toHaveLength(1);
  });
  it('a later rejection stops further events', () => {
    const { ab, pushed, state } = harness();
    ab.click({ href: 'mailto:a@b.c' });
    state.allowed = false;
    ab.click({ href: 'mailto:a@b.c' });
    expect(pushed).toHaveLength(1);
  });
});

describe('Clarity', () => {
  it('tags ab_variant', () => {
    const calls: string[][] = [];
    tagClarity({ setTag: (k, v) => calls.push([k, v]) });
    expect(calls).toEqual([['ab_variant', 'b']]);
  });
});

describe('ab_switch', () => {
  it('is an explicit event with from and to, and only after consent', () => {
    const { ab, pushed, state } = harness({ pathname: '/de/projects' });
    ab.click({ ab: 'ab_switch', href: '/de/projects?variant=a' });
    expect(pushed).toEqual([{ event: 'ab_switch', ab_variant: 'b', page_locale: 'de', ab_from: 'b', ab_to: 'a' }]);
    state.allowed = false;
    ab.click({ ab: 'ab_switch', href: '/?variant=a' });
    expect(pushed).toHaveLength(1);
  });
});
