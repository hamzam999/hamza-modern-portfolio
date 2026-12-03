// Media pipeline (WP8a). Run: `npm run media [-- --strict]`.
// media-src/projects/<slug>/desktop-full.(png|webp|jpg) [+ mobile-full.*]  (written by `npm run shots:projects`; legacy screenshot.* still read)
//   ->  public/projects/<slug>/hero-640|1280[|1920].avif|webp (16:10 top crop of the desktop capture; 1920 only when the source is >= 1920 px wide),
//       full-desktop.webp / full-mobile.webp (capped full-page layouts for the case page, see FULL below)
//   and src/content/media-manifest.json (hero widths, ratio, focal, full layouts, dominant colour, source hash). Missing sources are reported and skipped (exit 0 unless --strict).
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
// Full-page layouts shown inside the browser and phone frames on project pages. Source heights are capped (the frame says "Continues on the live site"),
// then resized to the delivered width and encoded at the highest WebP quality that fits the byte budget (WebP max side is 16383 px).
const FULL = {
  desktop: { cssWidth: 1440, capCssHeight: 7000, outWidth: 1200, budget: 350 * 1024, file: 'full-desktop.webp' },
  mobile: { cssWidth: 390, capCssHeight: 9000, outWidth: 585, budget: 300 * 1024, file: 'full-mobile.webp' },
};
const PIPELINE = 'v6-trace';
// The home page shows the desktop layout in a browser frame about 650 px wide: it gets its own AVIF at 960 px (1.5x), never the 1200 px WebP.
const FRAME = { file: 'frame-desktop.avif', width: 960, quality: 44, minQuality: 26, budget: 140 * 1024 };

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

/** Capped, resized full-page layout. Returns { file, width, height, cropped, bytes, quality }. */
async function fullPage(src, cfg, dir, warnings, slug) {
  const meta = await sharp(src, { limitInputPixels: false }).metadata();
  const scaleSrc = meta.width / cfg.cssWidth;
  const capSrc = Math.round(cfg.capCssHeight * scaleSrc);
  const cropped = meta.height > capSrc;
  const srcH = Math.min(meta.height, capSrc);
  let w = Math.min(cfg.outWidth, meta.width);
  let h = Math.round((srcH * w) / meta.width);
  const encode = async (width) => {
    const height = Math.round((srcH * width) / meta.width);
    const base = await sharp(src, { limitInputPixels: false }).extract({ left: 0, top: 0, width: meta.width, height: srcH }).resize({ width, height, kernel: 'lanczos3' }).toBuffer();
    let q = 80;
    let out = await sharp(base).webp({ quality: q, effort: 5, smartSubsample: true }).toBuffer();
    while (out.length > cfg.budget && q > 50) {
      q -= 6;
      out = await sharp(base).webp({ quality: q, effort: 5, smartSubsample: true }).toBuffer();
    }
    return { out, q, height };
  };
  // Quality never drops below 50; very noisy pages (particle fields) shrink in width instead, in 8% steps down to 70% of the target.
  let r = await encode(w);
  while (r.out.length > cfg.budget && w > cfg.outWidth * 0.7) {
    w = Math.round(w * 0.92);
    r = await encode(w);
  }
  h = r.height;
  const buf = r.out;
  const q = r.q;
  if (buf.length > cfg.budget) warnings.push(`${slug}/${cfg.file}: ${Math.round(buf.length / 1024)} KB at ${w}px / quality ${q} is over the ${Math.round(cfg.budget / 1024)} KB budget`);
  writeFileSync(path.join(dir, cfg.file), buf);
  return { file: cfg.file, width: w, height: h, cropped, bytes: buf.length, quality: q };
}

/** AVIF frame variant of full-desktop.webp for the home page cards (written from the capped full layout, so it has the same crop). Returns the manifest entry. */
async function frameVariant(dir) {
  const src = path.join(dir, 'full-desktop.webp');
  if (!existsSync(src)) return null;
  const meta = await sharp(src, { limitInputPixels: false }).metadata();
  const w = Math.min(FRAME.width, meta.width);
  const base = await sharp(src, { limitInputPixels: false }).resize({ width: w, kernel: 'lanczos3' }).toBuffer();
  // Highest quality that fits the byte budget (noisy particle pages take a lower one).
  let q = FRAME.quality;
  let out = await sharp(base).avif({ quality: q, effort: 6 }).toBuffer();
  while (out.length > FRAME.budget && q > FRAME.minQuality) {
    q -= 6;
    out = await sharp(base).avif({ quality: q, effort: 6 }).toBuffer();
  }
  writeFileSync(path.join(dir, FRAME.file), out);
  return { file: FRAME.file, width: w, height: Math.round((meta.height * w) / meta.width), bytes: out.length, quality: q };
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
    const mobileSrc = findSource(p.slug, 'mobile-full') ?? findSource(p.slug, 'mobile');
    const hash = sha1(shot, mobileSrc);
    const dir = path.join(OUT, p.slug);
    const prev = old[p.slug];
    // Retired aspects (covers, prints) never ship: drop any left from earlier pipeline versions.
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^(cover|print)-/.test(f)) rmSync(path.join(dir, f), { force: true });
    if (prev?.sourceHash === hash && prev.focal && JSON.stringify(prev.focal) === JSON.stringify(p.focal) && existsSync(path.join(dir, 'hero-640.webp')) && (!prev.full || Object.values(prev.full).every((f) => existsSync(path.join(dir, f.file))))) {
      manifest[p.slug] = prev;
      if (prev.full?.desktop && !(prev.frame && existsSync(path.join(dir, prev.frame.file)))) {
        prev.frame = await frameVariant(dir);
        console.log(`media: ${p.slug} frame ${Math.round(prev.frame.bytes / 1024)} KB`);
      }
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

    const full = {};
    if (path.basename(shot).startsWith('desktop-full')) full.desktop = await fullPage(shot, FULL.desktop, dir, warnings, p.slug);
    if (mobileSrc && path.basename(mobileSrc).startsWith('mobile-full')) full.mobile = await fullPage(mobileSrc, FULL.mobile, dir, warnings, p.slug);
    // Old generated names from earlier pipeline versions.
    for (const old of ['mobile-390', 'mobile-780']) for (const e of ['avif', 'webp']) rmSync(path.join(dir, `${old}.${e}`), { force: true });

    const stats = await sharp(heroBase).resize(64).stats();
    manifest[p.slug] = {
      hero: { widths: heroW, ratio: HERO_ASPECT },
      focal: p.focal,
      full: Object.keys(full).length ? full : null,
      frame: full.desktop ? await frameVariant(dir) : null,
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
