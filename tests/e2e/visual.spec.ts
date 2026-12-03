import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

// Baselines are generated with `npm run test:visual -- --update-snapshots` and committed after a reviewed change.
// Kept small on purpose: five page types in English and Arabic (the RTL check) at 1440 and 390 wide, viewport only, Chromium.
// Reduced motion removes motion noise (the hero shows its final name, frames show posters, no video plays).
const ROUTES = [
  ['home', ''],
  ['projects', '/projects'],
  ['project-navig', '/projects/navig'],
  ['arcade', '/arcade'],
  ['404', '/no-such-page'],
] as const;
const SIZES = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }] as const;

for (const lang of ['en', 'ar'] as const) {
  for (const [name, route] of ROUTES) {
    for (const size of SIZES) {
      test(`@visual ${lang} ${name} ${size.name}`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop-1440', 'one Chromium project; the two widths are set in the test');
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto((lang === 'en' ? '' : '/ar') + (route || (lang === 'en' ? '/' : '')));
        await waitReady(page);
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => Promise.all([...document.images].filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => Promise.race([i.decode().catch(() => undefined), new Promise((r) => setTimeout(r, 3000))]))));
        await page.waitForTimeout(600);
        await expect(page).toHaveScreenshot(`${lang}-${name}-${size.name}.png`, { animations: 'disabled', maxDiffPixelRatio: 0.01, mask: [page.locator('canvas'), page.locator('.consent')] });
      });
    }
  }
}
