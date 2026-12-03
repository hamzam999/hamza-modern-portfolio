// Media pipeline (WP8a). Run: `npm run media [-- --strict]`.
// media-src/projects/<slug>/desktop-full.(png|webp|jpg) [+ mobile-full.*]  (written by `npm run shots:projects`; legacy screenshot.* still read)
//   ->  public/projects/<slug>/hero-640|1280[|1920].avif|webp (16:10 top crop of the desktop capture; 1920 only when the source is >= 1920 px wide),
//   and src/content/media-manifest.json (hero widths, ratio, focal, dominant colour, source hash; the `preview` key is written by scripts/record-previews.mjs and kept).
//   The whole-page captures are build inputs only: they are no longer shipped (screen recordings replaced them, see `npm run previews`). Missing sources are reported and skipped (exit 0 unless --strict).
// media-src/profile/hamza.(jpg|png|webp) (optional portrait)        ->  public/profile/portrait-480|800.webp (true colour), src/content/profile-media.json
import sharp from 'sharp';
import ts from 'typescript';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'media-src/projects');
const OUT = path.join(ROOT, 'public/projects');
const MANIFEST = path.join(ROOT, 'src/content/media-manifest.json');
const strict = process.argv.includes('--strict');

const HERO_W = [640, 1280, 1920];
const PROFILE_SRC = path.join(ROOT, 'media-src/profile');
const PROFILE_OUT = path.join(ROOT, 'public/profile');
const PROFILE_MANIFEST = path.join(ROOT, 'src/content/profile-media.json');
const PROFILE_W = [480, 800];
const PROFILE_ASPECT = 0.8;
const HERO_ASPECT = 1.6;
const toHex = ([r, g, b]) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const PIPELINE = 'v7-heroes-only';
// Whole-page captures and the AVIF frame variant shipped before the screen recordings; any left in public/ is removed.
const RETIRED = ['full-desktop.webp', 'full-mobile.webp', 'frame-desktop.avif'];

/** Reads slug and media.focal from src/content/projects.core.ts without a build step. */
async function loadProjects() {
  const code = readFileSync(path.join(ROOT, 'src/content/projects.core.ts'), 'utf8');
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
  return mod.PROJECT_CORE.map((p) => ({ slug: p.slug, focal: p.media?.focal ?? { x: 0.5, y: 0.3 }, alt: p.media?.alt, altStatus: p.media?.altStatus }));
}

function findSource(slug, base) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const p = path.join(SRC, slug, `${base}.${ext}`);
    if (existsSync(p)) return p;
  }
  return null;
}

const sha1 = (...files) => {
  const h = createHash('sha1');
  h.update(PIPELINE);
  for (const f of files) if (f) h.update(readFileSync(f));
  return h.digest('hex');
};

async function writePair(img, file) {
  await img.clone().avif({ quality: 55, effort: 6 }).toFile(`${file}.avif`);
  await img.clone().webp({ quality: 78 }).toFile(`${file}.webp`);
}

/** Crops an aspect-ratio window of `region` (a Buffer) around the focal point. */
async function cropAspect(input, aspect, focal) {
  const { width: w, height: h } = await sharp(input).metadata();
  let cw = w;
  let ch = Math.round(w / aspect);
  if (ch > h) {
    ch = h;
    cw = Math.round(h * aspect);
  }
  const left = Math.max(0, Math.min(w - cw, Math.round(focal.x * w - cw / 2)));
  const top = Math.max(0, Math.min(h - ch, Math.round(focal.y * h - ch / 2)));
  return sharp(input).extract({ left, top, width: cw, height: ch });
}

/** Optional owner portrait, true colour. Absent source writes { portrait: null }. */
async function profilePortrait(warnings) {
  let src = null;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const p = path.join(PROFILE_SRC, `hamza.${ext}`);
    if (existsSync(p)) src = p;
  }
  if (!src) {
    rmSync(PROFILE_OUT, { recursive: true, force: true });
    writeFileSync(PROFILE_MANIFEST, `${JSON.stringify({ portrait: null }, null, 2)}\n`);
    console.log('media: no media-src/profile/hamza.(jpg|png|webp), the stamp placeholder is shown');
    return;
  }
  mkdirSync(PROFILE_OUT, { recursive: true });
  const meta = await sharp(src).metadata();
  if ((meta.width ?? 0) < 800) warnings.push(`profile: portrait is ${meta.width}px wide (800 recommended)`);
  const oriented = await sharp(src).rotate().toBuffer();
  const sizes = [];
  for (const w of PROFILE_W) {
    await sharp(oriented).resize({ width: w, height: Math.round(w / PROFILE_ASPECT), fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toFile(path.join(PROFILE_OUT, `portrait-${w}.webp`));
    sizes.push(w);
  }
  writeFileSync(PROFILE_MANIFEST, `${JSON.stringify({ portrait: { widths: sizes, ratio: PROFILE_ASPECT, sourceHash: sha1(src) } }, null, 2)}\n`);
  console.log(`media: portrait ${sizes.join(', ')}`);
}

async function main() {
  const projects = await loadProjects();
  const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
  const manifest = {};
  const missing = [];
  const warnings = [];

  for (const p of projects) {
    const shot = findSource(p.slug, 'desktop-full') ?? findSource(p.slug, 'screenshot');
    if (!shot) {
      missing.push(p.slug);
      continue;
    }
    const hash = sha1(shot);
    const dir = path.join(OUT, p.slug);
    const prev = old[p.slug];
    // Retired aspects (covers, prints) never ship: drop any left from earlier pipeline versions.
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^(cover|print)-/.test(f)) rmSync(path.join(dir, f), { force: true });
    for (const f of RETIRED) rmSync(path.join(dir, f), { force: true });
    if (prev?.sourceHash === hash && prev.focal && JSON.stringify(prev.focal) === JSON.stringify(p.focal) && existsSync(path.join(dir, 'hero-640.webp'))) {
      const { full: _full, frame: _frame, ...keep } = prev;
      manifest[p.slug] = keep;
      continue;
    }
    mkdirSync(dir, { recursive: true });
    const meta = await sharp(shot).metadata();
    if ((meta.width ?? 0) < 1280) warnings.push(`${p.slug}: capture is ${meta.width}px wide (heroes need at least 1280)`);
    if (p.altStatus === 'placeholder') warnings.push(`${p.slug}: media.alt is still a placeholder`);

    // Hero: 16:10 from the top of the capture (full-page captures are taller than 16:10), never upscaled.
    const heroBase = await (await cropAspect(shot, HERO_ASPECT, { x: 0.5, y: 0 })).png().toBuffer();
    const heroW = HERO_W.filter((w) => w <= (meta.width ?? 0));
    if (heroW.length === 0) heroW.push(Math.min(...HERO_W));
    for (const w of heroW) {
      await writePair(sharp(heroBase).resize({ width: w, withoutEnlargement: true }), path.join(dir, `hero-${w}`));
    }

    const stats = await sharp(heroBase).resize(64).stats();
    manifest[p.slug] = {
      hero: { widths: heroW, ratio: HERO_ASPECT },
      focal: p.focal,
      preview: prev?.preview ?? undefined, // screen recordings are written by scripts/record-previews.mjs
      dominant: toHex([stats.dominant.r, stats.dominant.g, stats.dominant.b]),
      sourceHash: hash,
    };
    console.log(`media: ${p.slug} done`);
  }

  // Remove generated output for slugs that no longer have a source (e.g. moved to media-src/_unverified).
  if (existsSync(OUT)) {
    for (const d of readdirSync(OUT, { withFileTypes: true })) {
      if (d.isDirectory() && !manifest[d.name]) rmSync(path.join(OUT, d.name), { recursive: true, force: true });
    }
  }

  await profilePortrait(warnings);

  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);

  for (const w of warnings) console.warn(`media warning: ${w}`);
  if (missing.length) {
    console.warn(`\nmedia: ${missing.length} of ${projects.length} projects have no screenshot (PosterFallback is shown):`);
    for (const slug of missing) console.warn(`  - media-src/projects/${slug}/desktop-full.png (npm run shots:projects)`);
  }
  console.log(`media: manifest has ${Object.keys(sorted).length} entries`);
  if (strict && missing.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
