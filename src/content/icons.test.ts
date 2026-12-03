import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

const PUBLIC = path.resolve(__dirname, '../../public');
const file = (n: string) => path.join(PUBLIC, n);

describe('icon set (npm run favicons)', () => {
  const sizes: Record<string, number> = {
    'favicon-16x16.png': 16, 'favicon-32x32.png': 32, 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512, 'icon-512-maskable.png': 512,
  };
  for (const [name, n] of Object.entries(sizes)) {
    it(`${name} is ${n}x${n}`, async () => {
      const m = await sharp(file(name)).metadata();
      expect([m.width, m.height, m.format]).toEqual([n, n, 'png']);
    });
  }

  it('favicon.ico holds 16, 32 and 48 px images', () => {
    const b = readFileSync(file('favicon.ico'));
    expect([b.readUInt16LE(0), b.readUInt16LE(2), b.readUInt16LE(4)]).toEqual([0, 1, 3]);
    const entries = [0, 1, 2].map((i) => ({ w: b[6 + 16 * i], h: b[7 + 16 * i], size: b.readUInt32LE(6 + 16 * i + 8), off: b.readUInt32LE(6 + 16 * i + 12) }));
    expect(entries.map((e) => [e.w, e.h])).toEqual([[16, 16], [32, 32], [48, 48]]);
    for (const e of entries) expect(b.subarray(e.off, e.off + 4).toString('hex')).toBe('89504e47');
    expect(entries[2]!.off + entries[2]!.size).toBe(b.length);
  });

  it('the apple icon and the maskable icon are full-bleed brand green', async () => {
    const brand = /fill="(#[0-9a-fA-F]{6})"/.exec(readFileSync(file('favicon.svg'), 'utf8'))![1]!;
    const want = [1, 3, 5].map((i) => parseInt(brand.slice(i, i + 2), 16));
    for (const n of ['apple-touch-icon.png', 'icon-512-maskable.png']) {
      const { data } = await sharp(file(n)).raw().toBuffer({ resolveWithObject: true });
      expect([data[0], data[1], data[2]], n).toEqual(want);
    }
  });

  it('logo-mark.svg equals favicon.svg', () => expect(readFileSync(file('logo-mark.svg'), 'utf8')).toBe(readFileSync(file('favicon.svg'), 'utf8')));
});

describe('site.webmanifest', () => {
  const m = JSON.parse(readFileSync(file('site.webmanifest'), 'utf8')) as { icons: { src: string; sizes: string; purpose?: string }[]; theme_color: string; background_color: string };
  it('references existing icons, one of them maskable', async () => {
    for (const i of m.icons) {
      expect(existsSync(file(i.src)), i.src).toBe(true);
      const meta = await sharp(file(i.src)).metadata();
      expect(`${meta.width}x${meta.height}`).toBe(i.sizes);
    }
    expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });
  it('uses the brand green and the cream page background', () => {
    expect(m.theme_color.toLowerCase()).toBe('#17603f');
    expect(m.background_color.toLowerCase()).toBe('#f7f3ea');
  });
});
