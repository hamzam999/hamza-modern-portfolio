// Screen recordings of the owner's public sites. Run: `npm run previews [-- slug ...] [--force]`
// For every project whose link.kind is 'live' or that has a public preview.url, records two takes with Playwright (recordVideo):
//   desktop 1440x900, mobile 440x956 (isMobile, touch)
// load, wait ~2 s, dismiss cookie banners and pop-ups, scroll through the page with eased wheel steps (so scroll-driven animations fire,
// about 26 s, slow sine-eased glides, pauses at sections), scroll back to the top. Never logs in, never submits a form.
// Then ffmpeg encodes (muted, 24 fps): WebM VP9 + MP4 H.264 at 1280x800 (desktop, <= 2.5 MB) and 390x844 (mobile, <= 2 MB), CRF tuned per file,
// plus AVIF/WebP posters. Output: public/projects/<slug>/preview-{desktop,mobile}.{webm,mp4} + -poster.{avif,webp}, and the `preview` key of
// src/content/media-manifest.json. Raw recordings stay in a temp folder and are never shipped.
// A site that fails to load, or records blank, is reported and gets no video (the typographic poster stays).
import { chromium } from '@playwright/test';
import ts from 'typescript';
import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/projects');
const MANIFEST = path.join(ROOT, 'src/content/media-manifest.json');
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const RAW = process.env.PREVIEW_RAW_DIR || mkdtempSync(path.join(os.tmpdir(), 'previews-raw-'));
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KB = 1024;

export const TAKES = {
  desktop: {
    context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    out: { w: 1280, h: 800 },
    cap: 2.5 * 1024 * KB,
    crf: { webm: 36, mp4: 28 },
  },
  mobile: {
    context: {
      viewport: { width: 440, height: 956 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    },
    out: { w: 390, h: 844 },
    cap: 2 * 1024 * KB,
    crf: { webm: 34, mp4: 26 },
  },
};
const FPS = 24;
const TARGET_S = 26; // scroll part: slow, like a person reading (about 24 to 28 s)

/** Per-slug tweaks (same idea as scripts/capture-project-shots.mjs): extra wait for WebGL, CSS to hide things. */
const TWEAKS = {
  navig: { extraWait: 6000 },
  // The hero is a four-slide banner slider whose later slides never load without its script.
  lammles: { slow: true, css: '.slide-banner-item:nth-child(n+2) { display: none !important; }' },
  'berbanto-atelier': { slow: true },
};

const HIDE_CSS = `
  [id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="gdpr" i],[id*="gdpr" i],
  [class*="newsletter-popup" i],[class*="popup" i],[class*="modal-overlay" i],
  iframe[src*="tawk" i],iframe[src*="crisp" i],iframe[src*="intercom" i],#tidio-chat,#hubspot-messages-iframe-container,
  [class*="chat-widget" i],[id*="chat-widget" i],#CybotCookiebotDialog,#onetrust-banner-sdk,.cc-window,.cky-consent-container { display: none !important; }
`;
// Phone numbers shown as tel: links are blurred (never show a personal number, even by accident).
const PRIVACY_CSS = `a[href^="tel:"], a[href^="https://wa.me"] { filter: blur(7px) !important; }`;

async function loadPublic() {
  const code = readFileSync(path.join(ROOT, 'src/content/projects.core.ts'), 'utf8');
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
  return mod.PROJECT_CORE.filter((p) => p.link?.kind === 'live' || p.preview?.url).map((p) => ({ slug: p.slug, url: p.preview?.url ?? p.link.url }));
}

async function blurPhones(page) {
  await page.evaluate(() => {
    const re = /(\+\d[\d\s().-]{7,}\d)|(\b\d{10}\b)/;
    document.querySelectorAll('body *').forEach((el) => {
      if (el.children.length === 0 && el.textContent && re.test(el.textContent) && !/script|style/i.test(el.tagName)) el.style.setProperty('filter', 'blur(7px)', 'important');
    });
  }).catch(() => {});
}

/** Clicks consent and close buttons that sit inside banners and dialogs. Never touches forms. */
async function dismiss(page) {
  const labels = /^(accept( all)?( cookies)?|allow( all)?|agree|i agree|got it|ok(ay)?|continue|close|no thanks|dismiss|reject all|decline)$/i;
  try {
    const buttons = page.locator('button, a[role="button"], [role="button"]');
    const n = Math.min(await buttons.count(), 80);
    for (let i = 0; i < n; i++) {
      const b = buttons.nth(i);
      const t = ((await b.innerText({ timeout: 300 }).catch(() => '')) || '').trim();
      if (t && t.length < 24 && labels.test(t) && (await b.isVisible().catch(() => false))) {
        const inBanner = await b.evaluate((el) => !!el.closest('[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[class*="banner" i],[role="dialog"],[class*="modal" i],[class*="popup" i]'));
        if (inBanner && !(await b.evaluate((el) => !!el.closest('form')))) await b.click({ timeout: 800 }).catch(() => {});
      }
    }
  } catch {}
  await page.addStyleTag({ content: HIDE_CSS + PRIVACY_CSS }).catch(() => {});
}

const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2; // sine in-out: gentle start and stop, no sudden speed

/** Wheel steps from the current scroll position to `to` over `ms`, eased. Falls back to scrollTo when a page ignores the wheel. */
async function glide(page, to, ms) {
  const from = await page.evaluate(() => window.scrollY);
  const dist = to - from;
  if (Math.abs(dist) < 2) return;
  const t0 = Date.now();
  let sent = 0;
  for (;;) {
    const t = Math.min(1, (Date.now() - t0) / ms);
    const want = Math.round(dist * ease(t));
    const d = want - sent;
    if (d !== 0) {
      await page.mouse.wheel(0, d);
      sent += d;
    }
    if (t >= 1) break;
    await sleep(8);
  }
  const y = await page.evaluate(() => window.scrollY);
  if (Math.abs(y - to) > Math.max(40, Math.abs(dist) * 0.25) && to <= (await page.evaluate(() => document.documentElement.scrollHeight - innerHeight))) {
    await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), to);
  }
}

async function scrollTake(page, tweak, vh) {
  if (tweak?.slow) await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => i.setAttribute('loading', 'eager')));
  const startAt = Date.now();
  const total = () => page.evaluate(() => document.documentElement.scrollHeight);
  let H = await total();
  const stops = Math.max(3, Math.min(7, Math.ceil((H - vh) / (vh * 0.9))));
  const pause = 1100;
  const downMs = Math.round((TARGET_S * 1000 - 1500 - pause * stops) / stops);
  await page.mouse.move(40, vh / 2);
  for (let i = 1; i <= stops; i++) {
    H = await total();
    const max = Math.max(0, H - vh);
    const to = Math.min(max, Math.round((max * i) / stops));
    await glide(page, to, Math.max(2200, downMs));
    await sleep(pause);
    if (to >= max && i < stops) break; // page ended early (shorter than measured)
  }
  await sleep(500);
  await glide(page, 0, 2400);
  await sleep(500);
  return (Date.now() - startAt) / 1000;
}

/** Records one take. Returns { raw, cut, secs } or null on failure. */
async function record(browser, slug, url, key, take, tweak) {
  const dir = path.join(RAW, slug, key);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const { width, height } = take.context.viewport;
  const ctx = await browser.newContext({ ...take.context, locale: 'en-US', recordVideo: { dir, size: { width, height } } });
  const t0 = Date.now();
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  let result = null;
  try {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    } catch {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await sleep(4000);
    }
    await sleep(2000 + (tweak?.extraWait ?? 0));
    await dismiss(page);
    await page.addStyleTag({ content: tweak?.css ?? '' }).catch(() => {});
    await blurPhones(page);
    await sleep(500);
    const cut = (Date.now() - t0) / 1000;
    const secs = await scrollTake(page, tweak, height);
    result = { cut, secs };
  } catch (e) {
    console.warn(`previews: ${slug} ${key} FAILED: ${String(e.message).split('\n')[0]}`);
  } finally {
    const video = page.video();
    await ctx.close();
    if (result && video) result.raw = await video.path();
  }
  return result && result.raw ? result : null;
}

const ff = (a) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
};

/** Encodes one codec, raising the CRF until the file fits the cap. */
function encode(raw, cut, secs, take, codec, file) {
  const vf = `fps=${FPS},scale=${take.out.w}:${take.out.h}:flags=lanczos,format=yuv420p`;
  let crf = take.crf[codec];
  for (;;) {
    const common = ['-ss', cut.toFixed(2), '-i', raw, '-t', secs.toFixed(2), '-vf', vf, '-an'];
    if (codec === 'webm') ff([...common, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf), '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', file]);
    else ff([...common, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', '-movflags', '+faststart', file]);
    const size = statSync(file).size;
    if (size <= take.cap || crf >= 56) return { size, crf };
    crf += 2;
  }
}

/** Frame at `t` seconds as a raw RGB buffer plus a PNG file; used for the posters and the blank check. */
function frame(file, t, png) {
  ff(['-ss', String(t), '-i', file, '-frames:v', '1', png]);
  return png;
}

async function stats(png) {
  const s = await sharp(png).stats();
  return { stdev: s.channels.reduce((n, c) => n + c.stdev, 0) / s.channels.length, mean: s.channels.reduce((n, c) => n + c.mean, 0) / s.channels.length };
}

async function build(slug, key, take, rec) {
  const dir = path.join(OUT, slug);
  mkdirSync(dir, { recursive: true });
  const tmp = path.join(RAW, slug, `${key}-enc`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const webm = path.join(tmp, `preview-${key}.webm`);
  const mp4 = path.join(tmp, `preview-${key}.mp4`);
  const a = encode(rec.raw, rec.cut, rec.secs, take, 'webm', webm);
  const b = encode(rec.raw, rec.cut, rec.secs, take, 'mp4', mp4);
  // Blank check: three frames through the video; a flat white, black or error page has almost no variation between and inside frames.
  const frames = [];
  for (const f of [0.1, 0.4, 0.7]) frames.push(await stats(frame(webm, +(rec.secs * f).toFixed(2), path.join(tmp, `chk-${f}.png`))));
  const flat = frames.every((s) => s.stdev < 7);
  if (flat) {
    console.warn(`previews: ${slug} ${key} looks BLANK (stdev ${frames.map((s) => s.stdev.toFixed(1)).join(', ')}); not shipped`);
    return null;
  }
  const png = frame(webm, 0.3, path.join(tmp, 'poster.png'));
  const pw = take.out.w;
  const poster = sharp(png).resize({ width: pw });
  await poster.clone().avif({ quality: 45, effort: 6 }).toFile(path.join(tmp, `preview-${key}-poster.avif`));
  await poster.clone().webp({ quality: 66 }).toFile(path.join(tmp, `preview-${key}-poster.webp`));
  for (const f of [`preview-${key}.webm`, `preview-${key}.mp4`, `preview-${key}-poster.avif`, `preview-${key}-poster.webp`]) renameSync(path.join(tmp, f), path.join(dir, f));
  const size = (f) => statSync(path.join(dir, f)).size;
  console.log(`previews: ${slug} ${key} ok: webm ${Math.round(a.size / KB)} KB (crf ${a.crf}), mp4 ${Math.round(b.size / KB)} KB (crf ${b.crf}), ${rec.secs.toFixed(1)} s, stdev ${frames.map((s) => s.stdev.toFixed(0)).join('/')}`);
  return {
    width: take.out.w,
    height: take.out.h,
    duration: Math.round(rec.secs * 10) / 10,
    webm: { file: `preview-${key}.webm`, bytes: size(`preview-${key}.webm`) },
    mp4: { file: `preview-${key}.mp4`, bytes: size(`preview-${key}.mp4`) },
    poster: { avif: `preview-${key}-poster.avif`, webp: `preview-${key}-poster.webp`, bytes: size(`preview-${key}-poster.avif`) },
  };
}

async function main() {
  const sites = (await loadPublic()).filter((p) => only.length === 0 || only.includes(p.slug));
  if (!existsSync(CHROME)) throw new Error(`Chromium not found at ${CHROME} (set CHROMIUM_PATH)`);
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const failed = [];
  console.log(`previews: raw recordings in ${RAW} (never shipped)`);
  for (const { slug, url } of sites) {
    manifest[slug] ??= {};
    const done = manifest[slug].preview ?? {};
    for (const [key, take] of Object.entries(TAKES)) {
      if (!force && done[key] && existsSync(path.join(OUT, slug, `preview-${key}.webm`))) {
        console.log(`previews: ${slug} ${key} exists, skipped (use --force)`);
        continue;
      }
      let entry = null;
      for (let attempt = 1; attempt <= 2 && !entry; attempt++) {
        const rec = await record(browser, slug, url, key, take, TWEAKS[slug]);
        if (rec) entry = await build(slug, key, take, rec).catch((e) => (console.warn(`previews: ${slug} ${key} encode failed: ${e.message}`), null));
        if (!entry) await sleep(2000);
      }
      if (entry) {
        done[key] = entry;
        manifest[slug].preview = done;
      } else {
        failed.push(`${slug}/${key}`);
        delete done[key];
        for (const f of readdirSync(path.join(OUT, slug)).filter((x) => x.startsWith(`preview-${key}`))) rmSync(path.join(OUT, slug, f), { force: true });
      }
      writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([x], [y]) => x.localeCompare(y))), null, 2)}\n`);
      await sleep(1500);
    }
  }
  await browser.close();
  if (failed.length) {
    console.warn(`previews: no usable recording for ${failed.join(', ')} (the typographic fallback stays)`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
