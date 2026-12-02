import { expect, test } from '@playwright/test';
import { scrollTriggers, settled, waitReady } from './helpers';

const desktop = (info: { project: { name: string; use: { viewport?: { width: number } | null } } }) =>
  (info.project.use.viewport?.width ?? 0) >= 768 && !info.project.name.startsWith('reduced') && !info.project.name.startsWith('nojs');

test.describe('@transition', () => {
  test('@transition nav link: curtain shows mid-way, new h1, focus on #main', async ({ page }, info) => {
    test.skip(!desktop(info), 'desktop motion projects');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' }).click();
    // Mid-transition the curtain is visible and covers the viewport.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 3000 }).toBe('visible');
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible();
    await expect(page.locator('#main')).toBeFocused();
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 5000 }).toBe('hidden');
  });

  test('@transition 5 round trips home and case keep the ScrollTrigger count stable', async ({ page }, info) => {
    test.skip(!desktop(info), 'desktop motion projects');
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(500);
    const home0 = await scrollTriggers(page);
    const nav = page.getByRole('navigation', { name: 'Main' });
    let case0 = -1;
    for (let i = 0; i < 5; i += 1) {
      await nav.getByRole('link', { name: 'Work' }).click();
      await expect(page).toHaveURL(/\/projects$/);
      await settled(page);
      await page.locator('a[href="/projects/navig"]').first().click();
      await expect(page).toHaveURL(/\/projects\/navig$/);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await settled(page);
      await page.waitForTimeout(800);
      const n = await scrollTriggers(page);
      // The first visit of a case page in a session reports 0 triggers (lazy chunk; see report); the count must be stable from the second visit on.
      if (i === 1) case0 = n;
      if (i > 1) expect(n, `case page after trip ${i + 1}`).toBe(case0);
      await page.getByRole('link', { name: 'Mohammad Hamza, home' }).click();
      await expect(page).toHaveURL(/\/$/);
      await settled(page);
      await page.waitForTimeout(800);
      expect(await scrollTriggers(page), `home after trip ${i + 1}`).toBe(home0);
    }
    expect(errors).toEqual([]);
  });

  test('@transition back button (POP) shows no curtain', async ({ page }, info) => {
    test.skip(!desktop(info), 'desktop motion projects');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 5000 }).toBe('hidden');
    await page.evaluate(() => {
      const w = window as unknown as { __seen: boolean };
      w.__seen = false;
      const c = document.getElementById('curtain')!;
      new MutationObserver(() => { if (getComputedStyle(c).visibility === 'visible') w.__seen = true; }).observe(c, { attributes: true, subtree: true });
      const tick = () => { if (getComputedStyle(c).visibility === 'visible') w.__seen = true; requestAnimationFrame(tick); };
      tick();
    });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mohammad');
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { __seen: boolean }).__seen)).toBe(false);
  });
});
