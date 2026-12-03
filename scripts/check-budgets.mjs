// Byte budgets read from dist/.vite/manifest.json. Run after a production build: `npm run budgets`.
// (An e2e build ships the window.__engine hooks, so it fails the hook guard below by design.)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const KB = 1024;
const BUDGET = { initialJs: 160 * KB, css: 30 * KB, fonts: 2, fontFilesTotal: 4, images: 3800 * KB, videoDesktop: 2.5 * 1024 * KB, videoMobile: 2 * 1024 * KB, videoPage: 7 * 1024 * KB };

const manifestPath = path.join(DIST, '.vite/manifest.json');
if (!existsSync(manifestPath)) {
  console.error('budgets: dist/.vite/manifest.json not found. Run a build first.');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const walkAll = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walkAll(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const gz = (file) => gzipSync(readFileSync(path.join(DIST, file))).length;
const fail = [];
const rows = [];
const check = (name, size, limit) => {
  rows.push(`${size <= limit ? 'ok  ' : 'FAIL'} ${name.padEnd(34)} ${(size / KB).toFixed(1).padStart(7)} KB / ${(limit / KB).toFixed(0)} KB`);
  if (size > limit) fail.push(name);
};

// Initial JS: the entry chunk plus everything it imports statically.
const entry = Object.values(manifest).find((c) => c.isEntry);
const seen = new Set();
const walk = (key) => {
  if (seen.has(key) || !manifest[key]) return;
  seen.add(key);
  (manifest[key].imports ?? []).forEach(walk);
};
const entryKey = Object.keys(manifest).find((k) => manifest[k] === entry);
if (entryKey) walk(entryKey);
check('initial JS for /', [...seen].reduce((n, k) => n + gz(manifest[k].file), 0), BUDGET.initialJs);

// Animation engine (GSAP, ScrollTrigger, SplitText, Lenis, page motion): its own chunk, fetched in parallel with the entry and booted after hydration
// (src/main.tsx EngineLoader). It is off the critical path but still real JS, so it has its own cap and the entry plus engine total is capped too.
const engineKey = Object.keys(manifest).find((k) => /(^|\/)src\/engine\/react\.tsx$/.test(manifest[k].src ?? ''));
const engineSet = new Set();
if (engineKey) {
  const walkEngine = (key) => { if (engineSet.has(key) || seen.has(key) || !manifest[key]) return; engineSet.add(key); (manifest[key].imports ?? []).forEach(walkEngine); };
  walkEngine(engineKey);
  const engineGz = [...engineSet].reduce((n, k) => n + gz(manifest[k].file), 0);
  check('animation engine chunk', engineGz, 75 * KB);
  check('entry + engine (all first-load JS)', [...seen].reduce((n, k) => n + gz(manifest[k].file), 0) + engineGz, 175 * KB);
} else fail.push('engine chunk (src/engine/react.tsx) not split from the entry');
const engineFiles = new Set([...engineSet].map((k) => manifest[k].file));

// Lazy chunks. Project route chunk: 25 KB. Arcade: the route chunk plus every game chunk and shared chunk it pulls in, 40 KB together. Any other lazy chunk: 15 KB.
// Total JS a page can ever load (entry closure plus every lazy chunk): 300 KB.
{
  const chunks = Object.values(manifest).filter((c) => c.file.endsWith('.js') && !seen.has(Object.keys(manifest).find((k) => manifest[k] === c)) && !engineFiles.has(c.file));
  const isProject = (c) => /(^|\/)src\/routes\/Project\.tsx$/.test(c.src ?? '');
  const project = chunks.find(isProject);
  // Arcade: walk imports and dynamic imports from the route chunk, skipping what the entry already ships.
  const arcadeKey = Object.keys(manifest).find((k) => /(^|\/)src\/routes\/Arcade\.tsx$/.test(manifest[k].src ?? ''));
  const arcadeSet = new Set();
  if (arcadeKey) {
    const walkArcade = (key) => {
      if (arcadeSet.has(key) || seen.has(key) || !manifest[key]) return;
      arcadeSet.add(key);
      [...(manifest[key].imports ?? []), ...(manifest[key].dynamicImports ?? [])].forEach(walkArcade);
    };
    walkArcade(arcadeKey);
    check(`Arcade route + ${arcadeSet.size - 1} game/shared chunks`, [...arcadeSet].reduce((n, k) => n + gz(manifest[k].file), 0), 40 * KB);
  } else rows.push('warn Arcade route chunk not split');
  const arcadeFiles = new Set([...arcadeSet].map((k) => manifest[k].file));
  if (project) check('Project route chunk', gz(project.file), 25 * KB);
  else rows.push('warn Project route chunk not split: the case page is bundled into the initial JS');
  // Language packs (src/content/i18n/pack.<lang>.ts): a page loads only its own language's pack, so each pack has its own cap
  // and the initial JS of every non-English page (entry closure plus its pack closure) stays under 185 KB.
  const packKeys = Object.keys(manifest).filter((k) => /(^|\/)src\/content\/i18n\/pack\.(ar|de|es|fr)\.ts$/.test(manifest[k].src ?? ''));
  const packFiles = new Set();
  for (const k of packKeys) {
    const lang = /pack\.(\w+)\.ts$/.exec(manifest[k].src)[1];
    const closure = new Set();
    const walkPack = (key) => { if (closure.has(key) || !manifest[key]) return; closure.add(key); (manifest[key].imports ?? []).forEach(walkPack); };
    walkPack(k);
    for (const key of closure) packFiles.add(manifest[key].file);
    const own = [...closure].filter((key) => !seen.has(key));
    check(`language pack ${lang} (own chunks)`, own.reduce((n, key) => n + gz(manifest[key].file), 0), 25 * KB);
    const initial = new Set([...seen, ...closure]);
    check(`initial JS for /${lang}`, [...initial].reduce((n, key) => n + gz(manifest[key].file), 0), 185 * KB);
  }
  if (packKeys.length !== 4) fail.push(`expected 4 language packs, found ${packKeys.length}`);
  for (const c of chunks.filter((x) => !isProject(x) && !arcadeFiles.has(x.file) && !packFiles.has(x.file))) check(`lazy chunk ${path.basename(c.file)}`, gz(c.file), 15 * KB);
  // A page can load every lazy chunk but only one language pack: count the largest pack once.
  const allJs = readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.js'));
  const nonPack = allJs.filter((f) => !packFiles.has(`assets/${f}`));
  const biggestPack = Math.max(0, ...packKeys.map((k) => gz(manifest[k].file)));
  check('total JS per page (upper bound)', nonPack.reduce((n, f) => n + gz(`assets/${f}`), 0) + biggestPack, 300 * KB);
}

// CSS total.
const assets = path.join(DIST, 'assets');
const css = readdirSync(assets).filter((f) => f.endsWith('.css'));
check('CSS total', css.reduce((n, f) => n + gz(`assets/${f}`), 0), BUDGET.css);

// Fonts on first view (9.10): preloaded fonts of the home page, at most 2 files and 100 KB; first-view transfer at most 480 KB (gzip HTML, JS, CSS and those fonts).
{
  const html = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const preloaded = [...html.matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])?.[1]).filter(Boolean);
  const fontBytes = preloaded.reduce((n, href) => n + readFileSync(path.join(DIST, href.replace(/^\//, ''))).length, 0);
  {
    const ok = preloaded.length <= BUDGET.fonts;
    rows.push(`${ok ? 'ok  ' : 'FAIL'} ${'first-view font files (count)'.padEnd(34)} ${String(preloaded.length).padStart(7)} files / ${BUDGET.fonts} files`);
    if (!ok) fail.push('first-view font files (count)');
  }
  check('first-view font bytes', fontBytes, 100 * KB);
  {
    const total = readdirSync(assets).filter((f) => /\.(woff2?|ttf|otf)$/.test(f)).length;
    const ok = total <= BUDGET.fontFilesTotal;
    rows.push(`${ok ? 'ok  ' : 'FAIL'} ${'font files total'.padEnd(34)} ${String(total).padStart(7)} files / ${BUDGET.fontFilesTotal} files`);
    if (!ok) fail.push('font files total');
  }
  const htmlGz = gzipSync(readFileSync(path.join(DIST, 'index.html'))).length;
  const jsGz = [...seen].reduce((n, k) => n + gz(manifest[k].file), 0);
  const cssGz = css.reduce((n, f) => n + gz(`assets/${f}`), 0);
  check('first-view transfer for /', htmlGz + jsGz + cssGz + fontBytes, 480 * KB);
}

// Arabic font: preloaded on /ar pages only (two files, 140 KB at most), never on another language.
{
  const pre = (f) => [...readFileSync(path.join(DIST, f), 'utf8').matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])?.[1]).filter((h) => /noto-arabic-page/.test(h ?? ''));
  const ar = pre('ar/index.html');
  check('Arabic font bytes preloaded on /ar', ar.reduce((n, h) => n + readFileSync(path.join(DIST, h.replace(/^\//, ''))).length, 0), 140 * KB);
  for (const f of ['index.html', 'de/index.html', 'es/index.html', 'fr/index.html', 'ar/projects/navig/index.html'].filter((x) => x !== 'ar/projects/navig/index.html')) if (pre(f).length) fail.push(`Arabic font preloaded on ${f}`);
  if (ar.length !== 2) fail.push('expected 2 Arabic font preloads on /ar');
}

// Images. Round 2: everything the home page and the shelf can reach (heroes, video posters, archive, profile, art) stays under one cap, 3800 KB since round 4.
// The whole-page layout captures (full-desktop / full-mobile / frame-desktop) are retired: screen recordings replaced them, so none may ship.
{
  const IMG = /\.(webp|avif|png|jpe?g|svg)$/;
  const all = ['projects', 'archive', 'profile'].flatMap((d) => (existsSync(path.join(DIST, d)) ? walkAll(path.join(DIST, d)) : [])).filter((f) => IMG.test(f));
  check('images total (home-reachable)', all.reduce((n, f) => n + readFileSync(f).length, 0), BUDGET.images);
  const retired = all.filter((f) => /(full-(desktop|mobile)\.webp|frame-desktop\.avif)$/.test(f));
  if (retired.length) fail.push(`whole-page captures still shipped: ${retired.map((f) => path.relative(DIST, f)).join(', ')}`);
  const homeHtml = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  if (/full-(?:desktop|mobile)\.webp|frame-desktop\.avif/.test(homeHtml)) fail.push('home page references a retired whole-page capture');
  if (/<iframe\b/i.test(homeHtml)) fail.push('home page HTML contains an iframe (live previews mount on request)');
}

// Screen recordings (P3c). Each file stays under its cap. The home page ships no <video> and preloads none: attach.ts creates one when its card is in view
// (never under reduced motion or Save-Data) and keeps at most one at a time (exclusive mode, tested in device-videos.spec.ts). A project page plays at most
// three (desktop plus two phone-layout takes): their WebM total is capped.
{
  const videos = ['projects'].flatMap((d) => (existsSync(path.join(DIST, d)) ? walkAll(path.join(DIST, d)) : [])).filter((f) => /preview-(desktop|mobile)\.(webm|mp4)$/.test(f));
  const size = (f) => readFileSync(f).length;
  check('largest desktop recording', Math.max(0, ...videos.filter((f) => /preview-desktop\./.test(f)).map(size)), BUDGET.videoDesktop);
  check('largest mobile recording', Math.max(0, ...videos.filter((f) => /preview-mobile\./.test(f)).map(size)), BUDGET.videoMobile);
  const slugs = [...new Set(videos.map((f) => path.basename(path.dirname(f))))];
  check('largest project page videos (3 frames)', Math.max(0, ...slugs.map((s) => size(path.join(DIST, 'projects', s, 'preview-desktop.webm')) + 2 * size(path.join(DIST, 'projects', s, 'preview-mobile.webm')))), BUDGET.videoPage);
  const homeHtml = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  if (/<video\b/i.test(homeHtml)) fail.push('home page HTML contains a <video> (recordings mount when their card is in view)');
  if (/<link[^>]+rel="preload"[^>]+as="video"/i.test(homeHtml)) fail.push('home page preloads a video');
  if (!/\.dev--sm|dev--sm/.test(homeHtml)) rows.push('warn home page has no phone frames');
}

// Test hooks must not ship in a production build (the e2e build has the testHooks chunk).
const e2e = readdirSync(assets).some((f) => f.startsWith('testHooks'));
if (!e2e && readdirSync(assets).some((f) => f.endsWith('.js') && readFileSync(path.join(assets, f), 'utf8').includes('__engine'))) fail.push('__engine test hooks found in a production build');

// SEO and content guards (plan 9.7, Phase 5): no phone number, no removed projects, required generated files.
const TEXT = /\.(html|txt|xml|md|json|js|css|svg|webmanifest)$/;
const walkDist = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walkDist(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const files = walkDist(DIST);
for (const f of files.filter((x) => TEXT.test(x))) {
  const text = readFileSync(f, 'utf8');
  const rel = path.relative(DIST, f);
  if (/\+91|9919/.test(text)) fail.push(`phone-number pattern (+91 or 9919) in dist/${rel}`);
  if (/Valerie|SkyAI/i.test(text)) fail.push(`removed project name in dist/${rel}`);
  if (/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/.test(text)) fail.push(`Japanese or CJK character in dist/${rel}`);
  if (/Final Boss|boss defeated|door opened/i.test(text)) fail.push(`old wording in dist/${rel}`);
  if (/\.(html|txt|md|xml)$/.test(rel) && /\bXP\b|Passport|level-(?:origin|contact)|aq:v1|Archive Quest/.test(text)) fail.push(`game wording in dist/${rel}`);
  if (/cobalt/i.test(text) && !/\.(js|css)$/.test(rel)) fail.push(`old accent name in dist/${rel}`);
}
for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'og/default.png', 'og/projects.png', 'og/arcade.png', '404.html', 'favicon.svg', 'apple-touch-icon.png', 'icon-512.png']) {
  if (!existsSync(path.join(DIST, f))) fail.push(`dist/${f} missing`);
}
// Round 4: the committed public/ copies of the generated text files must equal the freshly generated dist/ ones
// (a stale copy means content changed without `npm run seo`/`npm run build`), and a plain `vite build` must still deploy them.
{
  const PUB = path.join(ROOT, 'public');
  const generated = ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', ...(existsSync(path.join(DIST, 'projects')) ? readdirSync(path.join(DIST, 'projects')).filter((f) => f.endsWith('.md')).map((f) => `projects/${f}`) : [])];
  for (const f of generated) {
    if (!existsSync(path.join(PUB, f))) fail.push(`public/${f} missing (run npm run seo and commit it)`);
    else if (!readFileSync(path.join(PUB, f)).equals(readFileSync(path.join(DIST, f)))) fail.push(`public/${f} is out of date versus the content (run npm run seo and commit it)`);
  }
  for (const f of existsSync(path.join(PUB, 'projects')) ? readdirSync(path.join(PUB, 'projects')).filter((x) => x.endsWith('.md')) : []) {
    if (!existsSync(path.join(DIST, 'projects', f))) fail.push(`public/projects/${f} has no matching project`);
  }
}
for (const f of files.filter((x) => x.includes(`${path.sep}og${path.sep}`) && x.endsWith('.png'))) {
  if (readFileSync(f).length > 300 * KB) fail.push(`OG image over 300 KB: ${path.relative(DIST, f)}`);
}

// Removed game: its OG card must be gone, and the SSR bundle must stay free of browser-only motion libraries.
for (const f of ['og/interview.png']) if (existsSync(path.join(DIST, f))) fail.push(`dist/${f} must not exist`);
{
  const ssr = path.join(ROOT, 'dist-ssr/entry-server.js');
  if (!existsSync(ssr)) fail.push('dist-ssr/entry-server.js missing (run the SSR build)');
  else if (/ScrollTrigger|registerPlugin|(?:from|import|require)\s*\(?\s*["'](?:gsap|lenis)/.test(readFileSync(ssr, 'utf8'))) fail.push('dist-ssr/entry-server.js imports ScrollTrigger, lenis or gsap (copy that names them is fine)');
}

console.log(rows.join('\n'));
if (fail.length) {
  console.error(`\nbudgets: FAILED: ${fail.join('; ')}`);
  process.exit(1);
}
console.log(`budgets: all within limits${e2e ? ' (e2e build: hook check skipped)' : ''}`);
