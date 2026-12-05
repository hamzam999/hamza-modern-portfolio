import { expect, test, type Page } from '@playwright/test';

// Device mockups with screen recordings on the project page: three frames, nothing plays until the pointer is on one (desktop) or its
// Play button is pressed (touch), one recording at a time, no section for work without a public site.
// The e2e build runs the enhancer only when a spec sets window.__enableLive.
const enable = (page: Page) => page.addInitScript(() => { (window as unknown as { __enableLive: boolean }).__enableLive = true; });
const toDevs = async (page: Page) => { await page.locator('.devs').waitFor(); await page.evaluate(() => { const r = document.querySelector('.devs')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 120); }); };
const playing = (page: Page) => page.locator('.devs video').evaluateAll((l) => l.filter((v) => !(v as HTMLVideoElement).paused).length);

test.describe('@devices project page mockups', () => {
  test('three frames (desktop, tablet, phone) with posters; nothing plays on its own', async ({ page }) => {
    await enable(page);
    await page.goto('/projects/navig');
    await expect(page.getByRole('heading', { name: 'Browse it live' })).toHaveCount(1);
    await expect(page.locator('.devs .dev')).toHaveCount(3);
    await expect(page.locator('.devs .dev__poster')).toHaveCount(3);
    await toDevs(page);
    await page.waitForTimeout(1500);
    await expect(page.locator('.devs video')).toHaveCount(0);
  });

  test('hover plays one recording at a time on a mouse device', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'needs a hover pointer');
    await enable(page);
    await page.goto('/projects/navig');
    await toDevs(page);
    await page.locator('.devs .dev--tablet .dev__screen').hover();
    await expect.poll(() => playing(page)).toBe(1);
    await page.locator('.devs .dev--phone .dev__screen').hover();
    await expect.poll(() => playing(page)).toBe(1);
    await expect(page.locator('.devs .dev--phone video')).toHaveCount(1);
    await page.mouse.move(2, 2);
    await expect.poll(() => playing(page)).toBe(0);
  });

  test('a loader shows between the request and the first frame, then goes away', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'needs a hover pointer');
    await page.route(/\.(webm|mp4)$/, async (route) => { await new Promise((r) => setTimeout(r, 1800)); await route.continue(); });
    await enable(page);
    await page.goto('/projects/navig');
    await toDevs(page);
    const tab = page.locator('.devs .dev--tablet');
    await tab.locator('.dev__screen').hover();
    await expect(tab).toHaveClass(/is-loading/);
    await expect.poll(async () => Number(await tab.locator('.dev__load').evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.9);
    await expect(tab).not.toHaveClass(/is-loading/, { timeout: 15_000 });
    await expect(tab).toHaveClass(/is-playing/);
  });

  test('the old full-page desktop and phone viewer is gone; banner and facts sit side by side on wide screens', async ({ page }, info) => {
    await page.goto('/projects/navig');
    await expect(page.locator('.fpl')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Full-page layout' })).toHaveCount(0);
    if (info.project.name === 'desktop-1440') {
      const a = await page.locator('.pd__poster').boundingBox();
      const b = await page.locator('.pd__head').boundingBox();
      expect(a!.x).toBeLessThan(b!.x);
      expect(Math.abs(a!.y - b!.y)).toBeLessThan(80);
    }
  });

  test('private work with no recording has no device section', async ({ page }) => {
    await page.goto('/projects/unified-trading-crm');
    await expect(page.locator('.devs')).toHaveCount(0);
  });

  test('labels are translated', async ({ page }) => {
    await page.goto('/de/projects/navig');
    await expect(page.getByRole('heading', { name: 'Live ausprobieren' })).toHaveCount(1);
  });
});
