// Integrity crawl over the prerendered dist (run after a build: `npm run integrity`).
// Every route x language has a file; every internal href/src resolves; hreflang is reciprocal with x-default = English; the sitemap equals the
// prerendered pages; one canonical, one h1, a unique title of at most 70 characters per page; no English UI strings from the catalogue on
// de/es/fr/ar pages; no placeholder copy; no phone number; no em or en dash in the visible text of the Latin-language pages.
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const fail = [];
const bad = (route, msg) => fail.push(`${route}: ${msg}`);

const ssr = await import(pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href);
const { getAllRoutes, splitPath, LOCALES } = ssr;
const SITE = 'https://erhamza.tech';
const routes = getAllRoutes();

// English catalogue and every other catalogue, bundled from the TypeScript sources.
const tmp = join(root, 'node_modules/.cache/integrity');
mkdirSync(tmp, { recursive: true });
const entry = join(tmp, 'cat.ts');
const rel = (f) => join(root, 'src/content/i18n', f).replace(/\\/g, '/');
writeFileSync(entry, ['en', 'en.routes', 'en.late', 'ar', 'de', 'es', 'fr'].map((f, i) => `import * as m${i} from '${rel(f)}';`).join('\n') + '\nexport const all = { en: { ...m0.en, ...m1.enRoutes, ...m2.enLate }, ar: m3.ar, de: m4.de, es: m5.es, fr: m6.fr };\n');
await build({ entryPoints: [entry], outfile: join(tmp, 'cat.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' });
const { all: CAT } = await import(pathToFileURL(join(tmp, 'cat.mjs')).href + `?t=${Date.now()}`);
rmSync(entry);

const leaves = (v, p = '') => (typeof v === 'string' ? [[p, v]] : Array.isArray(v) ? v.flatMap((x, i) => leaves(x, `${p}[${i}]`)) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => leaves(x, `${p}.${k}`)) : []);
const fileOf = (route) => {
  const { locale, path } = splitPath(route);
  const pre = locale === 'en' ? '' : `/${locale}`;
  return path === '/404' ? join(dist, pre, '404.html') : path === '/' ? join(dist, pre, 'index.html') : join(dist, pre, path, 'index.html');
};
const urlOf = (route) => {
  const { locale, path } = splitPath(route);
  const pre = locale === 'en' ? '' : `/${locale}`;
  return path === '/' ? (locale === 'en' ? `${SITE}/` : `${SITE}${pre}`) : `${SITE}${pre}${path}`;
};
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');
const visible = (html) => decode(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

const resolves = (url) => {
  let p = decodeURIComponent(url.split('#')[0].split('?')[0]);
  if (!p) return true;
  const file = join(dist, p);
  if (/\.[a-z0-9]+$/i.test(p)) return existsSync(file);
  return existsSync(join(file, 'index.html')) || existsSync(`${file}.html`);
};

const pages = new Map(); // route -> { html, file }
for (const route of routes) {
  const file = fileOf(route);
  if (!existsSync(file)) { bad(route, `no prerendered file at ${file.replace(dist, 'dist')}`); continue; }
  pages.set(route, readFileSync(file, 'utf8'));
}

const titlesByLocale = new Map();
const placeholderTexts = LOCALES.flatMap((l) => [CAT[l].ui.placeholderAvailability, CAT[l].ui.placeholderReply]);
for (const [route, html] of pages) {
  const { locale, path } = splitPath(route);
  const is404 = path === '/404';
  const lang = /<html lang="([^"]+)" dir="([^"]+)"/.exec(html);
  if (!lang || lang[1] !== locale) bad(route, `html lang is ${lang?.[1]}, expected ${locale}`);
  if (lang && lang[2] !== (locale === 'ar' ? 'rtl' : 'ltr')) bad(route, `html dir is ${lang[2]}`);

  // One h1, one title, title length and uniqueness per language.
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) bad(route, `${h1} h1 elements`);
  const title = decode(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '');
  if (!title) bad(route, 'no title');
  if (title.length > 70) bad(route, `title is ${title.length} characters`);
  if (!is404) {
    const seen = titlesByLocale.get(`${locale}|${title}`);
    if (seen) bad(route, `title duplicates ${seen}: "${title}"`);
    else titlesByLocale.set(`${locale}|${title}`, route);
  }

  // Canonical and hreflang.
  const canon = [...html.matchAll(/<link rel="canonical"[^>]*>/g)].map((m) => attr(m[0], 'href'));
  if (is404) {
    if (canon.length) bad(route, 'the 404 page has a canonical');
  } else {
    if (canon.length !== 1) bad(route, `${canon.length} canonical links`);
    else if (canon[0] !== urlOf(route)) bad(route, `canonical ${canon[0]} is not ${urlOf(route)}`);
    const alts = new Map([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)"[^>]*>/g)].map((m) => [m[1], attr(m[0], 'href')]));
    if (alts.size !== LOCALES.length + 1) bad(route, `${alts.size} hreflang entries`);
    const enRoute = routes.find((r) => splitPath(r).locale === 'en' && splitPath(r).path === path);
    if (alts.get('x-default') !== urlOf(enRoute)) bad(route, `x-default is ${alts.get('x-default')}, expected the English URL`);
    for (const l of LOCALES) {
      const target = routes.find((r) => splitPath(r).locale === l && splitPath(r).path === path);
      if (!target) { bad(route, `no ${l} version of ${path}`); continue; }
      if (alts.get(l) !== urlOf(target)) bad(route, `hreflang ${l} is ${alts.get(l)}, expected ${urlOf(target)}`);
      // Reciprocal: that page lists this page back under this page's language.
      const back = /./.test(pages.get(target) ?? '') && [...(pages.get(target)).matchAll(/<link rel="alternate" hreflang="([^"]+)"[^>]*>/g)].find((m) => m[1] === locale);
      if (!back || attr(back[0], 'href') !== urlOf(route)) bad(route, `${l} version does not link back with hreflang ${locale}`);
    }
  }

  // Links and sources resolve.
  const refs = [];
  for (const m of html.matchAll(/<(a|link|img|source|video|script|use|iframe)\b[^>]*>/g)) {
    for (const name of ['href', 'src', 'poster']) {
      const v = attr(m[0], name);
      if (v) refs.push(v);
    }
    const ss = attr(m[0], 'srcset');
    if (ss) ss.split(',').forEach((c) => refs.push(c.trim().split(/\s+/)[0]));
  }
  for (const m of html.matchAll(/<meta[^>]+(?:property="og:image"|name="twitter:image")[^>]*>/g)) refs.push(attr(m[0], 'content'));
  for (let r of new Set(refs)) {
    if (!r || /^(mailto:|tel:|javascript:|data:|#)/.test(r)) continue;
    if (r.startsWith(SITE)) r = r.slice(SITE.length) || '/';
    else if (/^(https?:)?\/\//.test(r)) continue;
    if (!r.startsWith('/')) { bad(route, `relative reference "${r}"`); continue; }
    if (!resolves(r)) bad(route, `broken reference ${r}`);
  }

  // Text rules.
  const text = visible(html);
  if (/\+91|9919|\b\+?\d{2}[\s-]\d{5}[\s-]?\d{5}\b/.test(html)) bad(route, 'phone number pattern');
  if (/class="ph"|case-block--placeholder|Owner to write/.test(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))) bad(route, 'placeholder copy in production HTML');
  if (locale !== 'ar' && /[–—]/.test(text)) bad(route, `em or en dash in visible text: "${text.match(/.{0,25}[–—].{0,25}/)?.[0]}"`);
  if (locale !== 'en') {
    // English catalogue strings that the page shows verbatim although this language has a different string for that slot.
    const own = new Map(leaves(CAT[locale]));
    for (const [p, s] of leaves(CAT.en)) {
      if (s.length < 8 || !/\s/.test(s) || /\{\w+\}/.test(s) || own.get(p) === s) continue;
      if (text.includes(s)) bad(route, `English catalogue string "${s}" (${p}) shown in ${locale}`);
    }
  }
}

// Sitemap equals the prerendered pages (404s excluded).
{
  const sm = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const want = routes.filter((r) => splitPath(r).path !== '/404').map(urlOf);
  for (const u of want) if (!locs.includes(u)) bad('sitemap.xml', `missing ${u}`);
  for (const u of locs) if (!want.includes(u)) bad('sitemap.xml', `lists ${u}, which is not a prerendered page`);
  if (new Set(locs).size !== locs.length) bad('sitemap.xml', 'duplicate URLs');
}

console.log(`integrity: ${pages.size} pages (${routes.length} routes), ${LOCALES.length} languages`);
if (fail.length) {
  console.error(`integrity: ${fail.length} problem(s)\n- ${fail.slice(0, 80).join('\n- ')}${fail.length > 80 ? `\n... and ${fail.length - 80} more` : ''}`);
  process.exit(1);
}
console.log('integrity: ok');
