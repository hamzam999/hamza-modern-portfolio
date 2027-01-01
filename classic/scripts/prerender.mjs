// Build-time prerender (plan 9.6): renders every route with React's server renderer into dist/.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.env.CLASSIC_BASE ?? '/';
const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');

const templatePath = join(dist, 'index.html');
const savedTemplate = join(ssrDir, 'template.html');
let template = readFileSync(templatePath, 'utf8');
if (template.includes('<!--app-html-->')) writeFileSync(savedTemplate, template);
else if (existsSync(savedTemplate)) template = readFileSync(savedTemplate, 'utf8');
else throw new Error('dist/index.html is already prerendered and no template copy exists. Run the client build first.');

const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
const { render, getAllRoutes, getRouteMeta, getJsonLd, splitPath, dirOf } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);
const t0 = Date.now();

/** Preload exactly the two above-the-fold fonts (plan 3.7). */
const fontFiles = Object.values(manifest)
  .map((e) => e.file)
  .filter((f) => /inter-tight-latin-600-normal-.*\.woff2$|newsreader-latin-400-normal-.*\.woff2$/.test(f));
// The Arabic page font (Noto Sans Arabic subset) is preloaded on /ar pages only; no other language fetches it.
const arabicFonts = Object.values(manifest).map((e) => e.file).filter((f) => /noto-arabic-page-.*\.woff2$/.test(f));
const preloadsFor = (locale) => [...fontFiles, ...(locale === 'ar' ? arabicFonts : [])].map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${base}${f}">`);

/** The language pack chunk (and what it imports) is preloaded in that language's pages, so it is on its way before the bundle runs. */
function packPreloads(locale) {
  if (locale === 'en') return [];
  const key = Object.keys(manifest).find((k) => manifest[k].src === `src/content/i18n/pack.${locale}.ts`);
  if (!key) throw new Error(`no chunk for the ${locale} pack in the client manifest`);
  const files = new Set();
  const walk = (k) => { if (files.has(manifest[k].file)) return; files.add(manifest[k].file); (manifest[k].imports ?? []).forEach(walk); };
  walk(key);
  return [...files].reverse().map((f) => `<link rel="modulepreload" href="${base}${f}">`);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function headFor(meta, route) {
  const { locale, path } = splitPath(route);
  const pre = locale === 'en' ? '' : `/${locale}`;
  const tags = [`<title>${esc(meta.title)}</title>`];
  if (meta.description) tags.push(`<meta name="description" content="${esc(meta.description)}">`);
  tags.push(`<meta name="robots" content="${meta.robots}">`);
  if (meta.canonical) tags.push(`<link rel="canonical" href="${esc(meta.canonical)}">`);
  if (meta.og) {
    const prop = (k, v) => tags.push(`<meta property="${k}" content="${esc(v)}">`);
    const name = (k, v) => tags.push(`<meta name="${k}" content="${esc(v)}">`);
    prop('og:type', meta.og.type);
    prop('og:site_name', 'Mohammad Hamza');
    prop('og:locale', meta.ogLocale);
    prop('og:title', meta.title);
    prop('og:description', meta.description);
    prop('og:url', meta.canonical);
    prop('og:image', meta.og.image);
    prop('og:image:width', '1200');
    prop('og:image:height', '630');
    prop('og:image:alt', meta.og.imageAlt);
    name('twitter:card', 'summary_large_image');
    name('twitter:title', meta.title);
    name('twitter:description', meta.description);
    name('twitter:image', meta.og.image);
    name('twitter:image:alt', meta.og.imageAlt);
  }
  for (const a of meta.alternates) tags.push(`<link rel="alternate" hreflang="${a.locale}" href="${esc(a.href)}">`);
  tags.push(`<link rel="alternate" type="text/plain" href="${pre}/llms.txt" title="llms.txt">`);
  if (path.startsWith('/projects/')) tags.push(`<link rel="alternate" type="text/markdown" href="${pre}${path}.md">`);
  const ld = getJsonLd(route);
  // `<` is escaped so a stray "</script>" in content can never close the block.
  if (ld) tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  return [...tags, ...packPreloads(locale), ...preloadsFor(locale)].join('\n    ');
}

const problems = [];
const routes = getAllRoutes();
for (const route of routes) {
  const { locale, path } = splitPath(route);
  const meta = getRouteMeta(route);
  const html = render(route);
  const h1s = (html.match(/<h1[\s>]/g) ?? []).length;
  if (!/<main[\s>][\s\S]*?<\/main>/.test(html) || /<main[^>]*><\/main>/.test(html)) problems.push(`${route}: empty or missing <main>`);
  if (h1s !== 1) problems.push(`${route}: expected exactly one <h1>, found ${h1s}`);
  if (meta.title.length > 70) problems.push(`${route}: title is ${meta.title.length} characters (max 70)`);

  if (meta.canonical && meta.alternates.length !== 6) problems.push(`${route}: expected 5 hreflang alternates plus x-default`);

  const page = template
    .replace('<html lang="en">', () => `<html lang="${locale}" dir="${dirOf(locale)}">`)
    .replace('<!--app-head-->', () => headFor(meta, route))
    .replace('<!--app-html-->', () => html);
  const prefix = locale === 'en' ? '' : `/${locale}`;
  // English 404 stays /404.html (Vercel serves it); other languages get /<lang>/404.html.
  const file = path === '/404' ? join(dist, prefix, '404.html') : path === '/' ? join(dist, prefix, 'index.html') : join(dist, prefix, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page);
  if (process.env.PRERENDER_VERBOSE) console.log(`prerendered ${route.padEnd(36)} ${(page.length / 1024).toFixed(1)} KB`);
}
console.log(`prerendered ${routes.length} pages in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (problems.length) {
  console.error('\nPrerender checks failed:\n- ' + problems.join('\n- '));
  process.exit(1);
}
