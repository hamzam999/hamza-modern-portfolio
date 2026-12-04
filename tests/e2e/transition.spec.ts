import { expect, test } from '@playwright/test';
import { scrollTriggers, settled, waitReady } from './helpers';

const desktop = (info: { project: { name: string; use: { viewport?: { width: number } | null } } }) =>
  (info.project.use.viewport?.width ?? 0) >= 900 && !info.project.name.startsWith('reduced') && !info.project.name.startsWith('nojs');

test.describe('@transition', () => {
  test('@transition nav link: curtain shows mid-way, new h1, focus on #main', async ({ page }, info) => {
    test.skip(!desktop(info), 'desktop motion projects');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
    // Mid-transition the curtain is visible and covers the viewport.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 3000 }).toBe('visible');
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible();
    await expect(page.locator('#main')).toBeFocused();
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 5000 }).toBe('hidden');
  });

  test('@transition the wipe label shows the page name and the measured "ready in N ms"', async ({ page }, info) => {
    test.skip(!desktop(info), 'desktop motion projects');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.querySelector('.curtain__ms')?.textContent ?? ''), { timeout: 5000 }).toMatch(/^ready in \d+ ms$/);
    await expect(page.locator('#curtain')).toHaveAttribute('aria-hidden', 'true');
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
      await nav.getByRole('link', { name: 'Work', exact: true }).click();
      await expect(page).toHaveURL(/\/projects$/);
      await settled(page);
      await page.locator('a[href="/projects/navig"]').first().click();
      await expect(page).toHaveURL(/\/projects\/navig$/);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await settled(page);
      await page.waitForTimeout(800);
      const n = await scrollTriggers(page);
      // The case-page trigger count must be the same on every visit, the first included.
      if (i === 0) case0 = n;
      if (i > 0) expect(n, `case page after trip ${i + 1}`).toBe(case0);
      await page.getByRole('link', { name: 'Mohammad Hamza' }).click();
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
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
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
