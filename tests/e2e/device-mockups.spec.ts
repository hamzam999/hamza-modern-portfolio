import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

// Realistic device mockups (P3b): the right device per viewport on Selected-work cards and project pages, nothing overflows.
// One project runs all widths; the layout does not depend on the project.

const SIZES = [
  { w: 390, h: 844, phone: true },
  { w: 440, h: 956, phone: true },
  { w: 820, h: 1180, phone: false },
  { w: 1440, h: 900, phone: false },
];

for (const s of SIZES) {
  test.describe(`@mockups ${s.w}px`, () => {
    test.use({ viewport: { width: s.w, height: s.h } });

    test('home: every card shows the right device, inside its container, no overflow', async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop-1440', 'runs once; sets its own viewports');
      await page.goto('/');
      await waitReady(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const cards = page.locator('#work .card');
      const n = await cards.count();
      expect(n).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < n; i++) {
        const card = cards.nth(i);
        const want = s.phone ? '.dev--phone' : '.dev--desktop';
        const other = s.phone ? '.dev--desktop' : '.dev--phone';
        await expect(card.locator(want)).toBeVisible();
        await expect(card.locator(other)).toBeHidden();
        const box = await card.locator(want).boundingBox();
        const host = await card.locator('.card__dev').boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(host!.x - 1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(host!.x + host!.width + 1);
        // The screen keeps the device's viewport ratio (phone 440 x 956, desktop 1440 x 900).
        const sc = await card.locator(`${want} .dev__screen`).boundingBox();
        const ratio = s.phone ? 440 / 956 : 1440 / 900;
        expect(Math.abs(sc!.width / sc!.height - ratio)).toBeLessThan(0.01);
      }
    });

    test('project page: desktop, tablet and phone mockups fit and keep their ratios', async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop-1440', 'runs once; sets its own viewports');
      await page.goto('/projects/lammles');
      await waitReady(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const row = (await page.locator('.live__row').boundingBox())!;
      const want: Record<string, number> = { desktop: 1440 / 900, tablet: 834 / 1194, phone: 440 / 956 };
      for (const kind of ['desktop', 'tablet', 'phone']) {
        const dev = page.locator(`.live__row .dev--${kind}`);
        await expect(dev).toBeVisible();
        const b = (await dev.boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(row.x - 1);
        expect(b.x + b.width).toBeLessThanOrEqual(row.x + row.width + 1);
        const sc = (await dev.locator('.dev__screen').boundingBox())!;
        expect(Math.abs(sc.width / sc.height - want[kind]!)).toBeLessThan(0.01);
      }
      // Real chrome: traffic lights, a tab with the title, the real address.
      await expect(page.locator('.live__row .dev--desktop .dev__lights i')).toHaveCount(3);
      await expect(page.locator('.live__row .dev--desktop .dev__tab')).toContainText('Lammle');
      await expect(page.locator('.live__row .dev--desktop .dev__url')).toHaveText('lammles.com');
      await expect(page.locator('.live__row .dev--phone .dev__isl')).toHaveCount(1);
      await expect(page.locator('.live__row .dev--tablet .dev__cam')).toHaveCount(1);
    });
  });
}

test('blocked and private projects use the phone mockup on a phone-width home card', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'runs once');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitReady(page);
  const lammles = page.locator('#work .card', { has: page.locator('#work-lammles') });
  await expect(lammles.locator('.dev--phone')).toBeVisible();
  await expect(lammles.locator('.dev--phone')).toContainText('blocks embedding');
  await expect(lammles.locator('.dev--phone').getByRole('link', { name: /Open live site/ })).toHaveAttribute('href', 'https://www.lammles.com/');
});
