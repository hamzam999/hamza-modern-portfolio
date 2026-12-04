// Build-time prerender (plan 9.6): renders every route with React's server renderer into dist/.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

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
if (/ScrollTrigger|from "(?:gsap|lenis)[/"]/.test(readFileSync(join(ssrDir, 'entry-server.js'), 'utf8'))) {
  throw new Error('SSR bundle contains motion code');
}
const { render, getAllRoutes, getRouteMeta, getJsonLd, splitPath, dirOf } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);
const t0 = Date.now();

/** Preload the two first-view fonts: Archivo variable (everything) and Newsreader italic (the hero accent line). */
const fontFiles = Object.values(manifest)
  .map((e) => e.file)
  .filter((f) => /(archivo-var|newsreader-600i)-(?!latin1).*\.woff2$/.test(f));
// Only the home page sets type in Newsreader, so only it preloads that file. The Arabic font is preloaded on /ar pages only.
const arabicFonts = Object.values(manifest).map((e) => e.file).filter((f) => /noto-arabic-page-.*\.woff2$/.test(f));
const preloadsFor = (path, locale) =>
  [
    ...fontFiles.filter((f) => path === '/' || !/newsreader/.test(f)),
    ...(locale === 'ar' ? arabicFonts : []),
  ].map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${f}">`);

/** The language pack chunk (and what it imports) is preloaded in that language's pages, so it is on its way before the bundle runs. */
function packPreloads(locale) {
  if (locale === 'en') return [];
  const key = Object.keys(manifest).find((k) => manifest[k].src === `src/content/i18n/pack.${locale}.ts`);
  if (!key) throw new Error(`no chunk for the ${locale} pack in the client manifest`);
  const files = new Set();
  const walk = (k) => { if (files.has(manifest[k].file)) return; files.add(manifest[k].file); (manifest[k].imports ?? []).forEach(walk); };
  walk(key);
  return [...files].reverse().map((f) => `<link rel="modulepreload" href="/${f}">`);
}

/**
 * First-view loading: the stylesheet is inlined (no extra round trip before the first paint) and the app bundle is injected
 * after the first paint (two frames after DOMContentLoaded, or the load event if that comes first), so the huge hero name paints from HTML + CSS + fonts alone and the bundle never delays
 * first paint or the load event. The page is complete without script; the bundle only adds motion and navigation.
 */
function optimizeTemplate(t) {
  const css = t.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
  if (css) t = t.replace(css[0], () => `<style>${readFileSync(join(dist, css[1]), 'utf8')}</style>`);
  const entry = t.match(/<script type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/);
  if (!entry) return t;
  const pre = [...t.matchAll(/<link rel="modulepreload"[^>]*href="(\/assets\/[^"]+\.js)"[^>]*>/g)];
  for (const m of pre) t = t.replace(m[0], '');
  // The engine chunk (GSAP, Lenis, the hero intro) is a dynamic import the entry only discovers after it has run; hint it now so it downloads beside the entry instead of after it.
  const engineKey = Object.keys(manifest).find((k) => /src\/engine\/react\.tsx$/.test(k));
  const engineFiles = new Set();
  const addChunk = (k) => { const e = manifest[k]; if (!e || engineFiles.has(e.file)) return; engineFiles.add(e.file); (e.imports ?? []).forEach(addChunk); };
  if (engineKey) addChunk(engineKey);
  const preList = [...new Set([...pre.map((m) => m[1]), ...[...engineFiles].map((f) => '/' + f)])];
  t = t.replace(entry[0], '');
  const loader = `<script>(function(){var P=${JSON.stringify(preList)};function go(){P.forEach(function(h){var l=document.createElement('link');l.rel='modulepreload';l.href=h;document.head.appendChild(l)});var s=document.createElement('script');s.type='module';s.src=${JSON.stringify(entry[1])};document.body.appendChild(s)}var on=false;function once(){if(on)return;on=true;setTimeout(go,0)}if(document.readyState==='complete')once();else{addEventListener('load',once);addEventListener('DOMContentLoaded',function(){requestAnimationFrame(function(){requestAnimationFrame(function(){setTimeout(once,0)})})})}})()</script>`;
  return t.replace('</body>', () => `${loader}\n  </body>`);
}
template = optimizeTemplate(template);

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
  return [...tags, ...packPreloads(locale), ...preloadsFor(path, locale)].join('\n    ');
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
