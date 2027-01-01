// Open Graph images (plan 9.9): satori (element tree to SVG) + resvg (SVG to PNG), written to dist/og/. Each PNG must stay under 300 KB.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import { projectCard, siteCard } from './og/templates.mjs';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const S = await import(pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href);
const { PROJECTS, CATEGORY_LABEL, heroImage } = S;
const favicon = readFileSync(join(root, 'public/favicon.svg'));
const logo = `data:image/svg+xml;base64,${favicon.toString('base64')}`;

// satori reads TrueType/OpenType, not woff2: pin the Archivo variable file to one instance and convert it.
const archivo = readFileSync(join(root, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'));
const glyphs = Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => String.fromCodePoint(0x20 + i)).join('') + '’‘“”…×é·•';
const instance = (wght) => subsetFont(archivo, glyphs, { targetFormat: 'truetype', variationAxes: { wght, wdth: 100 } });
const fonts = [
  { name: 'Archivo', data: await instance(400), weight: 400, style: 'normal' },
  { name: 'Archivo', data: await instance(700), weight: 700, style: 'normal' },
];

const MAX = 300 * 1024;
const HOME_HERO = join(root, 'media-src/og/home-hero.png');
mkdirSync(join(dist, 'og', 'projects'), { recursive: true });

async function emit(rel, tree) {
  const svg = await satori(tree, { width: 1200, height: 630, fonts });
  let png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  if (png.length > MAX) png = await sharp(png).png({ palette: true, quality: 80, compressionLevel: 9 }).toBuffer();
  if (png.length > MAX) throw new Error(`${rel} is ${(png.length / 1024).toFixed(0)} KB (max 300)`);
  writeFileSync(join(dist, 'og', rel), png);
  return png.length;
}

const sizes = [];
const site = [
  ['default.png', { title: 'Mohammad Hamza', line: 'Senior frontend engineer', focus: '3D websites · Shopify checkouts · React and Next.js apps', logo }],
  ['arcade.png', { title: 'Arcade', line: 'Four small games to take a break', focus: 'Pong · Brick Breaker · Snake · Dodge', logo }],
  ['projects.png', { title: 'Work', line: `${PROJECTS.length} projects by Mohammad Hamza`, focus: 'Shopify · Web3 · 3D · Full-stack', logo }],
];
for (const [file, props] of site) {
  // `/` uses a real capture of the hero (media-src/og/home-hero.png, made by `npm run og:hero`) so the build needs no browser.
  // The old capture shows the retired design: use the generated card until WP9 re-captures the hero (OG_USE_HERO=1).
  if (file === 'default.png' && process.env.OG_USE_HERO === '1' && existsSync(HOME_HERO)) {
    let png = await sharp(HOME_HERO).resize(1200, 630, { fit: 'cover', position: 'top' }).png({ compressionLevel: 9, palette: true, quality: 90, effort: 9 }).toBuffer();
    if (png.length > MAX) throw new Error(`home hero og image is ${(png.length / 1024).toFixed(0)} KB (max 300)`);
    writeFileSync(join(dist, 'og', file), png);
    sizes.push([file, png.length]);
    continue;
  }
  sizes.push([file, await emit(file, siteCard(props))]);
}

for (const p of PROJECTS) {
  const hero = heroImage(p.slug);
  const imageUri = null;
  const src = hero ? join(dist, hero.path) : null;
  if (src && existsSync(src)) {
    // Real hero capture as the card: 1200x630 crop of the top of the page (jpeg, under 300 KB).
    let q = 84;
    let jpg = await sharp(src).resize(1200, 630, { fit: 'cover', position: 'north' }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
    while (jpg.length > MAX && q > 40) {
      q -= 8;
      jpg = await sharp(src).resize(1200, 630, { fit: 'cover', position: 'north' }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
    }
    if (jpg.length > MAX) throw new Error(`projects/${p.slug}.jpg is ${(jpg.length / 1024).toFixed(0)} KB (max 300)`);
    writeFileSync(join(dist, 'og', 'projects', `${p.slug}.jpg`), jpg);
    sizes.push([`projects/${p.slug}.jpg`, jpg.length]);
    continue;
  }
  const summary = p.seo.llmsSummary.length > 120 ? `${p.seo.llmsSummary.slice(0, 117).replace(/\s+\S*$/, '')}…` : p.seo.llmsSummary;
  const tree = projectCard({ eyebrow: CATEGORY_LABEL[p.category], title: p.title, summary, imageUri, year: p.year, logo });
  sizes.push([`projects/${p.slug}.png`, await emit(`projects/${p.slug}.png`, tree)]);
}
const total = sizes.reduce((n, [, s]) => n + s, 0);
console.log(`og images: ${sizes.length} written to dist/og (largest ${(Math.max(...sizes.map(([, s]) => s)) / 1024).toFixed(0)} KB, total ${(total / 1024).toFixed(0)} KB)`);
