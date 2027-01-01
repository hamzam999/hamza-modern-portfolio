// Byte budgets (plan 9.10) read from dist/.vite/manifest.json. Run after a build: `npm run budgets`.
// P3 creates the script with the JS, CSS and shelf-chunk budgets; later phases extend it (arcade chunk, fonts, SEO checks).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const KB = 1024;
const BUDGET = { initialJs: 112 * KB /* 110 + 2: the recordings of 12 projects are listed in media-manifest.json, which the home bundle imports */, shelf: 18 * KB, sheet: 14 * KB, arcade: 14 * KB, arcadeGame: 6 * KB, css: 34 * KB, fonts: 5, images: 3800 * KB, fullDesktop: 350 * KB, fullMobile: 300 * KB, fullTotal: 7000 * KB, heroPrint: 64 * KB, urduFont: 80 * KB };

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

// Lazy chunks by source file.
const chunkOf = (needle) => Object.values(manifest).find((c) => c.isDynamicEntry && c.src?.includes(needle));
const shelf = chunkOf('components/shelf/Shelf.tsx');
if (shelf) check('shelf chunk', gz(shelf.file), BUDGET.shelf);
else fail.push('shelf chunk missing from the manifest');
const sheet = chunkOf('components/shelf/DetailSheet.tsx');
if (sheet) check('detail sheet chunk', gz(sheet.file), BUDGET.sheet);
const arcade = chunkOf('routes/Arcade');
if (arcade) check('arcade chunk', gz(arcade.file), BUDGET.arcade);
// Brick Breaker, Snake and Dodge: the shared frame (with its shared helper chunk) and each game load only when picked.
const arcadeFrame = chunkOf('components/arcade/ArcadeGame');
if (arcadeFrame) check('arcade game frame (lazy)', [arcadeFrame.file, ...(arcadeFrame.imports ?? []).map((k) => manifest[k])
  .filter((c) => c && !c.isEntry && !(arcade?.imports ?? []).some((k) => manifest[k] === c)) // chunks the Arcade route already loaded (language strings) are not extra
  .map((c) => c.file)].reduce((n, f) => n + gz(f), 0), BUDGET.arcadeGame);
else fail.push('arcade game frame chunk missing from the manifest');
for (const g of ['bricks', 'snake', 'dodge']) {
  const c = chunkOf(`components/arcade/games/${g}`);
  if (c) check(`arcade game: ${g} (lazy)`, gz(c.file), BUDGET.arcadeGame);
  else fail.push(`arcade game ${g} missing from the manifest`);
}

// Language packs (src/content/i18n/pack.<lang>.ts): a page loads only its own language's pack (one chunk, preloaded in that
// language's HTML), so each pack has its own cap and the initial JS of every non-English home page (entry closure plus its pack
// closure) may exceed the English budget by 25 KB at most. English stays at BUDGET.initialJs.
{
  const packKeys = Object.keys(manifest).filter((k) => /(^|\/)src\/content\/i18n\/pack\.(ar|de|es|fr)\.ts$/.test(manifest[k].src ?? ''));
  if (packKeys.length !== 4) fail.push(`expected 4 language packs, found ${packKeys.length}`);
  for (const k of packKeys) {
    const lang = /pack\.(\w+)\.ts$/.exec(manifest[k].src)[1];
    const closure = new Set();
    const walkPack = (key) => { if (closure.has(key) || !manifest[key]) return; closure.add(key); (manifest[key].imports ?? []).forEach(walkPack); };
    walkPack(k);
    const own = [...closure].filter((key) => !seen.has(key));
    check(`language pack ${lang} (own chunks)`, own.reduce((n, key) => n + gz(manifest[key].file), 0), 25 * KB);
    const initial = new Set([...seen, ...closure]);
    check(`initial JS for /${lang}`, [...initial].reduce((n, key) => n + gz(manifest[key].file), 0), BUDGET.initialJs + 25 * KB);
  }
}

// CSS total.
const assets = path.join(DIST, 'assets');
const css = readdirSync(assets).filter((f) => f.endsWith('.css'));
check('CSS total', css.reduce((n, f) => n + gz(`assets/${f}`), 0), BUDGET.css);

// Fonts on first view (9.10): preloaded fonts of the home page, at most 5 files and 150 KB; first-view transfer at most 450 KB (gzip HTML, JS, CSS and those fonts).
{
  const html = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const preloaded = [...html.matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])?.[1]).filter(Boolean);
  const fontBytes = preloaded.reduce((n, href) => n + readFileSync(path.join(DIST, href.replace(/^\//, ''))).length, 0);
  {
    const ok = preloaded.length <= BUDGET.fonts;
    rows.push(`${ok ? 'ok  ' : 'FAIL'} ${'first-view font files (count)'.padEnd(34)} ${String(preloaded.length).padStart(7)} files / ${BUDGET.fonts} files`);
    if (!ok) fail.push('first-view font files (count)');
  }
  check('first-view font bytes', fontBytes, 150 * KB);
  const htmlGz = gzipSync(readFileSync(path.join(DIST, 'index.html'))).length;
  const jsGz = [...seen].reduce((n, k) => n + gz(manifest[k].file), 0);
  const cssGz = css.reduce((n, f) => n + gz(`assets/${f}`), 0);
  check('first-view transfer for /', htmlGz + jsGz + cssGz + fontBytes, 450 * KB);
}

// Arabic font: preloaded on /ar pages only (two files, 140 KB at most), never on another language.
{
  const pre = (f) => [...readFileSync(path.join(DIST, f), 'utf8').matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])?.[1]).filter((h) => /noto-arabic-page/.test(h ?? ''));
  const ar = pre('ar/index.html');
  check('Arabic font bytes preloaded on /ar', ar.reduce((n, h) => n + readFileSync(path.join(DIST, h.replace(/^\//, ''))).length, 0), 140 * KB);
  for (const f of ['index.html', 'de/index.html', 'es/index.html', 'fr/index.html']) if (pre(f).length) fail.push(`Arabic font preloaded on ${f}`);
  if (ar.length !== 2) fail.push('expected 2 Arabic font preloads on /ar');
  // Every language's home page declares its language and direction, and lists all five hreflang alternates plus x-default.
  for (const [f, lang, dir] of [['index.html', 'en', 'ltr'], ['ar/index.html', 'ar', 'rtl'], ['de/index.html', 'de', 'ltr'], ['es/index.html', 'es', 'ltr'], ['fr/index.html', 'fr', 'ltr']]) {
    const html = readFileSync(path.join(DIST, f), 'utf8');
    if (!html.includes(`<html lang="${lang}" dir="${dir}">`)) fail.push(`dist/${f}: expected <html lang="${lang}" dir="${dir}">`);
    if ((html.match(/rel="alternate" hreflang=/g) ?? []).length !== 6) fail.push(`dist/${f}: expected 6 hreflang links`);
  }
}

// Urdu font (round 2): content-hashed subset referenced by fonts.css must exist in dist and stay small.
{
  const css = readFileSync(path.join(ROOT, 'src/styles/fonts.css'), 'utf8');
  const m = /\/fonts\/(noto-nastaliq-urdu-700-subset\.[0-9a-f]{8}\.woff2)/.exec(css);
  if (!m) fail.push('fonts.css has no content-hashed Urdu font');
  else if (!existsSync(path.join(DIST, 'fonts', m[1]))) fail.push(`dist/fonts/${m[1]} missing (run npm run urdu)`);
  else check('Urdu font (woff2)', readFileSync(path.join(DIST, 'fonts', m[1])).length, BUDGET.urduFont);
}

// Images. Round 2: everything the home page and the shelf can reach (heroes, covers, prints, archive, profile, art) stays under one cap, 3800 KB since round 4 (18th project, 72 KB tech icon sprite; was 3400 in round 3)
// (11 projects now have captures: about 280 KB of hero avif+webp and 100 KB of covers and prints each; the home view only loads the covers and three prints, see first-view transfer).
// Round 3: the full-page layouts (full-desktop.webp / full-mobile.webp) are tall images that only project pages and the detail sheet load
// (lazy, inside a scrolling frame), so they get their own caps: 350 KB per desktop image, 300 KB per mobile image and a total for all of them.
// They never count toward the home-view budgets; the first-view transfer check above stays at 450 KB.
{
  const IMG = /\.(webp|avif|png|jpe?g|svg)$/;
  const all = ['projects', 'archive', 'profile', 'art'].flatMap((d) => (existsSync(path.join(DIST, d)) ? walkAll(path.join(DIST, d)) : [])).filter((f) => IMG.test(f));
  const isFull = (f) => /full-(desktop|mobile)\.webp$/.test(f);
  // Screen-recording posters (project pages only, on request) get their own cap.
  const isPoster = (f) => /preview-(desktop|mobile)-poster\./.test(f);
  const posters = all.filter(isPoster);
  const shared = all.filter((f) => !isFull(f) && !isPoster(f));
  const fulls = all.filter(isFull);
  check('images total (home-reachable)', shared.reduce((n, f) => n + readFileSync(f).length, 0), BUDGET.images);
  const prints = all.filter((f) => /print-\d+\.webp$/.test(f));
  check('largest hero print', Math.max(0, ...prints.map((f) => readFileSync(f).length)), BUDGET.heroPrint);
  check('largest full-page desktop image', Math.max(0, ...fulls.filter((f) => f.endsWith('full-desktop.webp')).map((f) => readFileSync(f).length)), BUDGET.fullDesktop);
  check('largest full-page mobile image', Math.max(0, ...fulls.filter((f) => f.endsWith('full-mobile.webp')).map((f) => readFileSync(f).length)), BUDGET.fullMobile);
  check('full-page layouts total (project pages)', fulls.reduce((n, f) => n + readFileSync(f).length, 0), BUDGET.fullTotal);
  check('recording posters total (project pages)', posters.reduce((n, f) => n + readFileSync(f).length, 0), 1500 * 1024);
  // Recordings load only on request (preload none): each file stays under 5 MB.
  const vids = walkAll(path.join(DIST, 'projects')).filter((f) => /preview-(desktop|mobile)\.(webm|mp4)$/.test(f));
  check('largest screen recording', Math.max(0, ...vids.map((f) => readFileSync(f).length)), 5 * 1024 * 1024);
  // The home page HTML must not reference a full-page image.
  const homeHtml = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  if (/full-(desktop|mobile)\.webp/.test(homeHtml)) fail.push('home page references a full-page layout image');
}

// Test hooks must not ship in a production build (the e2e build has the testHooks chunk).
const e2e = readdirSync(assets).some((f) => f.startsWith('testHooks'));
if (!e2e && readdirSync(assets).some((f) => f.endsWith('.js') && readFileSync(path.join(assets, f), 'utf8').includes('__aq'))) fail.push('__aq test hooks found in a production build');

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
  if (/cobalt/i.test(text) && !/\.(js|css)$/.test(rel)) fail.push(`old accent name in dist/${rel}`);
}
for (const f of ['ar', 'de', 'es', 'fr'].flatMap((l) => [`${l}/index.html`, `${l}/404.html`, `${l}/llms.txt`, `${l}/llms-full.txt`, `${l}/projects/navig/index.html`, `${l}/arcade/index.html`, `${l}/interview-framework/index.html`]).concat(['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'og/default.png', 'og/projects.png', 'og/arcade.png', 'og/interview.png', '404.html', 'favicon.svg', 'apple-touch-icon.png', 'icon-512.png'])) {
  if (!existsSync(path.join(DIST, f))) fail.push(`dist/${f} missing`);
}
// Round 4: the committed public/ copies of the generated text files must equal the freshly generated dist/ ones
// (a stale copy means content changed without `npm run seo`/`npm run build`), and a plain `vite build` must still deploy them.
{
  const PUB = path.join(ROOT, 'public');
  const mdIn = (base) => (existsSync(path.join(DIST, base, 'projects')) ? readdirSync(path.join(DIST, base, 'projects')).filter((f) => f.endsWith('.md')).map((f) => path.join(base, 'projects', f)) : []);
  const generated = ['robots.txt', 'sitemap.xml', ...['', 'ar', 'de', 'es', 'fr'].flatMap((l) => [path.join(l, 'llms.txt'), path.join(l, 'llms-full.txt'), ...mdIn(l)])];
  for (const f of generated) {
    if (!existsSync(path.join(PUB, f))) fail.push(`public/${f} missing (run npm run seo and commit it)`);
    else if (!readFileSync(path.join(PUB, f)).equals(readFileSync(path.join(DIST, f)))) fail.push(`public/${f} is out of date versus the content (run npm run seo and commit it)`);
  }
  for (const l of ['', 'ar', 'de', 'es', 'fr']) {
    for (const f of existsSync(path.join(PUB, l, 'projects')) ? readdirSync(path.join(PUB, l, 'projects')).filter((x) => x.endsWith('.md')) : []) {
      if (!existsSync(path.join(DIST, l, 'projects', f))) fail.push(`public/${l}/projects/${f} has no matching project`);
    }
  }
}
for (const f of files.filter((x) => x.includes(`${path.sep}og${path.sep}`) && x.endsWith('.png'))) {
  if (readFileSync(f).length > 300 * KB) fail.push(`OG image over 300 KB: ${path.relative(DIST, f)}`);
}

console.log(rows.join('\n'));
if (fail.length) {
  console.error(`\nbudgets: FAILED: ${fail.join('; ')}`);
  process.exit(1);
}
console.log(`budgets: all within limits${e2e ? ' (e2e build: hook check skipped)' : ''}`);
