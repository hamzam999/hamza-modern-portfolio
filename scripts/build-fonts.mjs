// Font subsets (npm run fonts). Outputs are committed source files; the build does not re-run this.
//   src/assets/fonts/archivo-var.woff2      Archivo variable, wdth 75..125, wght 400..900, Latin subset
//   src/assets/fonts/newsreader-600i.woff2  Newsreader italic 600, ASCII subset (the one accent phrase on the home page)
//   src/assets/fonts/martian-mono-400.woff2 Martian Mono 400, digits and the units that travel with them
//   src/assets/fonts/noto-arabic-700.woff2  Noto Sans Arabic 700 (SIL OFL), U+0621 only: the hamza in the header logo
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import subsetFont from 'subset-font';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'src/assets/fonts');
mkdirSync(out, { recursive: true });

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');

const archivoText = range(0x20, 0x7e) + '’‘“”…×é·•' + ' ';
const monoText = '0123456789.,:+%×/ -msFPSKB' + ' ';

const archivoSrc = readFileSync(resolve(root, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'));
const monoSrc = readFileSync(resolve(root, 'node_modules/@fontsource/martian-mono/files/martian-mono-latin-400-normal.woff2'));

let archivo;
try {
  archivo = await subsetFont(archivoSrc, archivoText, {
    targetFormat: 'woff2',
    variationAxes: { wdth: { min: 75, max: 125 }, wght: { min: 400, max: 900 } },
  });
  console.log('fonts: Archivo subset with narrowed axes');
} catch (e) {
  console.warn(`fonts: variationAxes rejected (${e.message}); subsetting glyphs only`);
  archivo = await subsetFont(archivoSrc, archivoText, { targetFormat: 'woff2' });
}
const newsSrc = readFileSync(resolve(root, 'node_modules/@fontsource/newsreader/files/newsreader-latin-600-italic.woff2'));
const news = await subsetFont(newsSrc, archivoText, { targetFormat: 'woff2' });
const mono = await subsetFont(monoSrc, monoText, { targetFormat: 'woff2' });

const arabicSrc = readFileSync(resolve(root, 'node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2'));
const arabic = await subsetFont(arabicSrc, '\u0621', { targetFormat: 'woff2' });
writeFileSync(resolve(out, 'noto-arabic-700.woff2'), arabic);
console.log(`fonts: noto-arabic-700.woff2 ${arabic.length} bytes`);

// Arabic pages: Noto Sans Arabic 400 (text) and 800 (display), Arabic block, supplement and presentation forms. Loaded on /ar only.
const arabicRanges = range(0x0600, 0x06ff) + range(0x0750, 0x077f) + range(0xfb50, 0xfdff) + range(0xfe70, 0xfeff) + ' ·.,:;!?()%+/0123456789';
for (const w of [400, 800]) {
  const src = readFileSync(resolve(root, `node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-${w}-normal.woff2`));
  const f = await subsetFont(src, arabicRanges, { targetFormat: 'woff2' });
  writeFileSync(resolve(out, `noto-arabic-page-${w}.woff2`), f);
  console.log(`fonts: noto-arabic-page-${w}.woff2 ${f.length} bytes`);
}
writeFileSync(resolve(out, 'archivo-var.woff2'), archivo);
writeFileSync(resolve(out, 'martian-mono-400.woff2'), mono);
writeFileSync(resolve(out, 'newsreader-600i.woff2'), news);
console.log(`fonts: archivo-var.woff2 ${archivo.length} bytes, martian-mono-400.woff2 ${mono.length} bytes, newsreader-600i.woff2 ${news.length} bytes`);
if (archivo.length > 92000) {
  console.error('fonts: Archivo subset is over 92,000 bytes');
  process.exit(1);
}
