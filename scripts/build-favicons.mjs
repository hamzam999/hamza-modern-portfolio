// Icon set (npm run favicons), generated ONLY from public/favicon.svg, which this script never writes.
//   favicon.ico (16, 32, 48, PNG-compressed entries), favicon-16x16.png, favicon-32x32.png,
//   apple-touch-icon.png (180, glyph on the brand green, about 12% padding), icon-192.png, icon-512.png (ticket on cream),
//   icon-512-maskable.png (glyph on brand green inside the 80% safe circle), logo-mark.svg (a copy of favicon.svg).
import { Resvg } from '@resvg/resvg-js';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PUB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const svg = readFileSync(path.join(PUB, 'favicon.svg'), 'utf8');
const BRAND = /<path fill="(#[0-9a-fA-F]{6})"/.exec(svg)?.[1];
const glyph = /(<path fill="#[0-9a-fA-F]{6}" transform=[^>]*>)/.exec(svg)?.[1];
const ticket = /(<path fill="#[0-9a-fA-F]{6}" d="[^"]*"\/>)/.exec(svg)?.[1];
if (!BRAND || !glyph || !ticket) throw new Error('favicon.svg: expected a ticket path and a glyph path');
const CREAM = '#F7F3EA';
const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
/** Scale around the centre of the 64 box. */
const zoom = (k, inner) => `<g transform="translate(32 32) scale(${k}) translate(-32 -32)">${inner}</g>`;

const png = (s, size) => new Resvg(s, { fitTo: { mode: 'width', value: size } }).render().asPng();
// Glyph is 31 units tall: k = 1.57 leaves 12% padding top and bottom (apple), k = 1.2 keeps its diagonal inside the maskable safe circle.
const onBrand = (k) => wrap(`<rect width="64" height="64" fill="${BRAND}"/>${zoom(k, glyph)}`);
const onCream = wrap(`<rect width="64" height="64" fill="${CREAM}"/>${zoom(0.82, ticket + glyph)}`);

/** ICO container with PNG-compressed images (Vista and later, every browser). */
function ico(sizes) {
  const imgs = sizes.map((s) => png(svg, s));
  const head = Buffer.alloc(6 + 16 * imgs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = head.length;
  imgs.forEach((b, i) => {
    const o = 6 + 16 * i;
    head[o] = sizes[i] >= 256 ? 0 : sizes[i]; head[o + 1] = head[o]; head[o + 4] = 1; head[o + 6] = 32;
    head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12);
    off += b.length;
  });
  return Buffer.concat([head, ...imgs]);
}

const out = (name, data) => writeFileSync(path.join(PUB, name), data);
out('favicon.ico', ico([16, 32, 48]));
out('favicon-16x16.png', png(svg, 16));
out('favicon-32x32.png', png(svg, 32));
out('apple-touch-icon.png', png(onBrand(1.57), 180));
out('icon-192.png', png(onCream, 192));
out('icon-512.png', png(onCream, 512));
out('icon-512-maskable.png', png(onBrand(1.2), 512));
copyFileSync(path.join(PUB, 'favicon.svg'), path.join(PUB, 'logo-mark.svg'));
console.log(`favicons: brand ${BRAND}; ico 16/32/48, png 16/32/180/192/512/512-maskable, logo-mark.svg`);
