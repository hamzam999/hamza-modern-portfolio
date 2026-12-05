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

  test('private work with no recording has no device section', async ({ page }) => {
    await page.goto('/projects/unified-trading-crm');
    await expect(page.locator('.devs')).toHaveCount(0);
  });

  test('labels are translated', async ({ page }) => {
    await page.goto('/de/projects/navig');
    await expect(page.getByRole('heading', { name: 'Live ausprobieren' })).toHaveCount(1);
  });
});
