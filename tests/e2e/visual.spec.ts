import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

// Baselines are generated once with `npm run test:visual -- --update-snapshots` and committed after review.
// Reduced motion removes motion noise. Excluded from `npm run test:e2e` until baselines exist.
const ROUTES = [
  ['home', '/'],
  ['projects', '/projects'],
  ['project-navig', '/projects/navig'],
  ['404', '/no-such-page'],
] as const;

for (const [name, route] of ROUTES) {
  test(`@visual ${name}`, async ({ page }, info) => {
    test.skip(!['desktop-1440', 'reduced-390'].includes(info.project.name), 'two baselines per route: 1440 and 390');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    await waitReady(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot(`${name}-${info.project.name}.png`, { animations: 'disabled', maxDiffPixelRatio: 0.01, mask: [page.locator('canvas'), page.locator('.consent')] });
  });
}
