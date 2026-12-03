import { expect, test, type Page } from '@playwright/test';
import { scrollAll, scrollTriggers, settled, waitReady } from './helpers';

// Scroll animations on the home page (src/motion/home.ts). Motion projects run the first block, reduced projects the second;
// the JavaScript-disabled case lives in nojs.spec.ts.
const hiddenText = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a, main b')].filter((e) => {
      const el = e as HTMLElement;
      // The pinned titles fade out on purpose once their cards cover them.
      if (!el.innerText?.trim() || el.closest('.sr-only, [aria-hidden="true"], .pin-spacer')) return false;
      let n: HTMLElement | null = el;
      while (n && n.id !== 'main') {
        const cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return true;
        n = n.parentElement;
      }
      return false;
    }).map((e) => (e as HTMLElement).innerText.slice(0, 30)),
  );

test.describe('@home-motion', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
  });

  test('@home-motion everything is visible after a scroll, counts land, no overflow, no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('/');
    await waitReady(page);
    await scrollAll(page, 350);
    await page.waitForTimeout(2200);
    // Hero lead and card text are scrubbed dim words: they only have to be present and not fully transparent.
    expect(await hiddenText(page)).toEqual([]);
    const counts = await page.locator('[data-count]').evaluateAll((els) => els.map((e) => [e.textContent, `${(e as HTMLElement).dataset.count}${(e as HTMLElement).dataset.suffix}`]));
    for (const [shown, final] of counts) expect(shown).toBe(final);
    expect(await page.locator('#contact-title').getAttribute('aria-label')).toMatch(/^Got a build\?\s+Say hello\.$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('@home-motion headings keep real text and the colour wipe, rail and line exist', async ({ page }, info) => {
    await page.goto('/');
    await waitReady(page);
    await expect(page.locator('#build h2')).toContainText('Four kinds of work clients hire me for');
    await expect(page.locator('.wipe')).toHaveCount(7);
    await page.evaluate(() => scrollTo(0, document.getElementById('how')!.getBoundingClientRect().top + scrollY + 200));
    await expect.poll(() => page.locator('nav[aria-label="Sections"] a[aria-current="location"]').getAttribute('aria-label')).toBe('Method');
    if ((info.project.use.viewport?.width ?? 0) > 900) {
      // 3 + 11 (the hero no longer pins): pinned titles and the sticky stack only exist on wide screens.
      expect(await page.evaluate(() => document.querySelectorAll('.pin-spacer').length)).toBeGreaterThanOrEqual(2);
    } else {
      // Phones pin nothing: the hero is a plain hero.
      expect(await page.evaluate(() => document.querySelectorAll('.pin-spacer').length)).toBe(0);
    }
  });

  test('@home-motion ScrollTrigger count is stable after a round trip and the wipes are removed', async ({ page }, info) => {
    test.skip(!info.project.name.includes('1440'), 'one wide project');
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(500);
    const n0 = await scrollTriggers(page);
    expect(n0).toBeGreaterThan(20);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await settled(page);
    expect(await page.locator('.wipe').count()).toBe(0);
    await page.getByRole('link', { name: 'Mohammad Hamza' }).click();
    await expect(page).toHaveURL(/\/$/);
    await settled(page);
    await page.waitForTimeout(800);
    expect(await scrollTriggers(page)).toBe(n0);
  });
});

test.describe('@home-reduced', () => {
  test('@home-reduced no hidden state, no wipe, no pin, counts are final', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('reduced'), 'reduced-motion projects only');
    await page.goto('/');
    await waitReady(page);
    await scrollAll(page, 500);
    expect(await hiddenText(page)).toEqual([]);
    await expect(page.locator('.wipe')).toHaveCount(0);
    expect(await page.evaluate(() => document.querySelectorAll('.pin-spacer').length)).toBe(0);
    const words = await page.evaluate(() => [...document.querySelectorAll('main p')].filter((p) => Number(getComputedStyle(p).opacity) < 1).length);
    expect(words).toBe(0);
    await expect(page.locator('#contact-title')).toHaveText(/Got a build\?\s*Say hello\./i);
    await expect(page.locator('.mail')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
