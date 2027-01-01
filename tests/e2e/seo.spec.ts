import { expect, test } from '@playwright/test';
import { PROJECTS } from '../../src/content/projects';

const SITE = 'https://erhamza.tech';
const INDEXABLE = ['/', '/projects', '/arcade', ...PROJECTS.map((p) => `/projects/${p.slug}`)];
const attr = (html: string, re: RegExp) => html.match(re)?.[1];

for (const route of INDEXABLE) {
  test(`@seo ${route}: head tags, JSON-LD and one H1 in the built HTML`, async ({ request }) => {
    const res = await request.get(route);
    expect(res.status()).toBe(200);
    const html = await res.text();
    const title = attr(html, /<title>([^<]+)<\/title>/);
    expect(title, 'title').toBeTruthy();
    expect(title!.length).toBeLessThanOrEqual(70);
    const desc = attr(html, /<meta name="description" content="([^"]+)"/);
    expect(desc!.length).toBeGreaterThan(60);
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/)!;
    expect(canonical).toMatch(/^https:\/\//);
    expect(canonical.endsWith(route === '/' ? '/' : route)).toBe(true);
    expect(canonical.endsWith('/') && route !== '/').toBe(false);
    expect(html).toContain('<meta name="robots" content="index, follow">');
    for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:site_name', 'og:type', 'og:locale', 'og:image:width', 'og:image:height']) {
      expect(html, p).toContain(`<meta property="${p}"`);
    }
    expect(attr(html, /<meta property="og:image:width" content="(\d+)"/)).toBe('1200');
    expect(attr(html, /<meta property="og:image:height" content="(\d+)"/)).toBe('630');
    expect(attr(html, /<meta property="og:image" content="([^"]+)"/)).toMatch(/^https:\/\/.+\/og\/.+\.(png|jpg)$/);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    for (const n of ['twitter:title', 'twitter:description', 'twitter:image']) expect(html, n).toContain(`<meta name="${n}"`);
    expect(attr(html, /<meta property="og:title" content="([^"]+)"/)).toBe(title!.replace(/&amp;/g, '&'));
    expect(attr(html, /<meta property="og:url" content="([^"]+)"/)).toBe(canonical);
    expect(html).toContain('<link rel="alternate" type="text/plain" href="/llms.txt"');
    expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);

    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]!);
    expect(blocks).toHaveLength(1);
    const ld = JSON.parse(blocks[0]!);
    expect(ld['@context']).toBe('https://schema.org');
    expect(Array.isArray(ld['@graph'])).toBe(true);
    expect(html).not.toMatch(/\+91|9919/);
    if (route.startsWith('/projects/')) expect(html).toContain(`<link rel="alternate" type="text/markdown" href="${route}.md">`);
  });
}

test('@seo og images exist and stay under 300 KB', async ({ request }) => {
  const paths = ['/og/default.png', '/og/projects.png', '/og/arcade.png'];
  for (const p of PROJECTS) {
    const html = await (await request.get(`/projects/${p.slug}`)).text();
    paths.push(new URL(/<meta property="og:image" content="([^"]+)"/.exec(html)![1]!).pathname);
  }
  for (const p of paths) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(200);
    const body = await res.body();
    expect(body.length, p).toBeLessThan(300 * 1024);
    // Projects with a captured hero use a jpeg crop of it, the rest a generated png card.
    if (p.endsWith('.jpg')) expect(body.subarray(0, 2).toString('hex'), p).toBe('ffd8');
    else expect(body.subarray(1, 4).toString(), p).toBe('PNG');
  }
});

test('@seo llms.txt, llms-full.txt, robots.txt and sitemap.xml return 200 with the right content type', async ({ request }) => {
  const want: Record<string, RegExp> = {
    '/llms.txt': /^text\/plain/,
    '/llms-full.txt': /^text\/plain/,
    '/robots.txt': /^text\/plain/,
    '/sitemap.xml': /xml/,
  };
  for (const [url, type] of Object.entries(want)) {
    const res = await request.get(url);
    expect(res.status(), url).toBe(200);
    expect(res.headers()['content-type'], url).toMatch(type);
    expect((await res.text()).length, url).toBeGreaterThan(40);
  }
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms).toContain('/projects/downtowns-fashion');
});

test('@seo robots.txt points at the sitemap and allows crawling', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  expect(txt).toMatch(/User-agent: \*\nAllow: \//);
  expect(txt).toMatch(/Sitemap: https:\/\/.+\/sitemap\.xml/);
});

test('@seo sitemap lists exactly the indexable routes, with hero images only for existing heroes', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml.startsWith('<?xml')).toBe(true);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
  const pages = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname).filter((p) => !/^\/(ar|de|es|fr)(\/|$)/.test(p)); // the English URLs; other languages are checked in i18n.spec.ts
  expect(pages.sort()).toEqual([...INDEXABLE].sort());
  expect(locs.some((l) => l.includes('/404'))).toBe(false);
  expect([...xml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].length).toBe(INDEXABLE.length * 5);
  for (const m of xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
    const res = await request.get(new URL(m[1]!).pathname);
    expect(res.status(), m[1]).toBe(200);
  }
});

test('@seo llms.txt, llms-full.txt and project markdown twins are served and phone-free', async ({ request }) => {
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms.startsWith('# Mohammad Hamza\n\n> ')).toBe(true);
  for (const p of PROJECTS) expect(llms).toContain(`${SITE}/projects/${p.slug}`);
  const full = await (await request.get('/llms-full.txt')).text();
  expect(full).toContain('erhamza.dev@gmail.com');
  for (const p of PROJECTS) expect(full).toContain(`## ${p.title}`);
  expect(full + llms).not.toMatch(/\+91|9919|Valerie|SkyAI/i);
  expect(full + llms).not.toMatch(/ERC-?(721|1155)[^.]{0,40}\bon (Sui|Solana)/i);
  const md = await request.get('/projects/navig.md');
  expect(md.status()).toBe(200);
  expect(await md.text()).toContain('# NAVIG');
});

test('@seo unknown path returns a real 404 with noindex', async ({ request }) => {
  const res = await request.get('/no-such-page');
  expect(res.status()).toBe(404);
  const html = await res.text();
  expect(html).toContain('<meta name="robots" content="noindex">');
  expect(html).not.toContain('rel="canonical"');
});

test('@seo private and shut-down projects have no outbound sameAs in JSON-LD', async ({ request }) => {
  for (const p of PROJECTS.filter((x) => x.link.kind === 'private' || x.link.kind === 'offline')) {
    const html = await (await request.get(`/projects/${p.slug}`)).text();
    expect(html, p.slug).not.toContain('"sameAs"');
  }
});

test('@seo old game routes and OG cards are gone, the new arcade is live', async ({ request }) => {
  expect((await request.get('/interview-framework')).status()).toBe(404);
  expect((await request.get('/arcade')).status()).toBe(200);
  for (const p of ['/og/interview.png']) {
    const res = await request.get(p);
    expect(res.headers()['content-type'] ?? '', p).not.toMatch(/image\/png/);
  }
});

test('@seo sitemap lists exactly 21 URLs: home, projects index, arcade and the 18 projects', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const all = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  expect(all).toHaveLength(105); // 21 pages in each of 5 languages
  const pages = all.filter((p) => !/^\/(ar|de|es|fr)(\/|$)/.test(p));
  expect(pages).toHaveLength(21);
  expect(PROJECTS).toHaveLength(18);
  expect(pages).toContain('/');
  expect(pages).toContain('/projects');
  expect(pages).toContain('/arcade');
  expect(pages).not.toContain('/404');
});

test('@seo 404 page has one H1 and a way home', async ({ request }) => {
  const html = await (await request.get('/no-such-page')).text();
  expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
  expect(html).toContain('href="/"');
  expect(html).not.toMatch(/Archive Quest|Passport/);
});
