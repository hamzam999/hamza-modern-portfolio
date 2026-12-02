import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

test.describe('@loader', () => {
  test('@loader first visit: loader hidden within 2600 ms, flag stored', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
    await page.goto('/');
    const t0 = Date.now();
    await expect(page.locator('#loader')).toBeHidden({ timeout: 2600 });
    expect(Date.now() - t0).toBeLessThan(2600);
    expect(await page.evaluate(() => sessionStorage.getItem('loader:v1'))).toBe('1');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('@loader second load in the session skips the waterfall', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
    await page.goto('/');
    await waitReady(page);
    await page.goto('/projects');
    expect(await page.evaluate(() => document.documentElement.classList.contains('first-visit'))).toBe(false);
    const t0 = Date.now();
    await expect(page.locator('#loader')).toBeHidden({ timeout: 2000 });
    expect(Date.now() - t0).toBeLessThan(1500);
    // The waterfall rows are never filled on a repeat visit.
    expect(await page.locator('#loader [data-waterfall] > *').count()).toBe(0);
  });
});
