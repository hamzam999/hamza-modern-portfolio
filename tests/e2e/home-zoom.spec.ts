import { expect, test, type Page } from '@playwright/test';
import { scrollTriggers, settled, waitReady } from './helpers';

// The hero zoom-out (src/motion/home.ts zoomIntro): a huge name that scrubs down to the normal hero while the stage is pinned.
const h1Width = (page: Page) => page.locator('#hero h1').evaluate((e) => e.getBoundingClientRect().width);
const restOpacity = (page: Page) => page.locator('#hero .lead').evaluate((e) => Number(getComputedStyle(e).opacity) * Number(getComputedStyle(e.parentElement!).opacity));

test.describe('@home-zoom', () => {
  test('@home-zoom at scroll 0 the name is huge, after the pin it is normal size and the hero is revealed', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
    test.skip(!/^(desktop-1440|mobile-360)$/.test(info.project.name), 'two representative sizes');
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1600);
    const vw = page.viewportSize()!.width;
    const vh = page.viewportSize()!.height;
    expect(await h1Width(page)).toBeGreaterThan(vw * 1.3);
    expect(await restOpacity(page)).toBeLessThan(0.05);
    await expect(page.locator('.s1__strip')).toBeVisible();
    await expect(page.locator('.s1__strip .btn').first()).toBeInViewport();
    await expect(page.locator('.s1__strip .btn').nth(1)).toBeInViewport();
    expect(await page.locator('.s1__strip').evaluate((e) => parseFloat(getComputedStyle(e.querySelector('.s1__slead')!).fontSize))).toBeGreaterThanOrEqual(vw > 900 ? 20 : 17);
    await expect(page.locator('.s1__strip')).toHaveAttribute('aria-hidden', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const pin = vh * (vw > 900 ? 1.2 : 0.9);
    await page.evaluate((y) => scrollTo(0, y * 0.5), pin);
    await page.waitForTimeout(500);
    const mid = await h1Width(page);
    await page.evaluate((y) => scrollTo(0, y + 40), pin);
    await page.waitForTimeout(700);
    const end = await h1Width(page);
    expect(end).toBeLessThan(vw * 0.95);
    expect(mid).toBeGreaterThan(end);
    expect(await restOpacity(page)).toBeGreaterThan(0.95);
    await expect(page.locator('.s1__strip')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test('@home-zoom focusing a hero control jumps the zoom to its end', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
    test.skip(!/^(desktop-1440|mobile-360)$/.test(info.project.name), 'two representative sizes');
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1600);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.locator('#hero .btn').first().focus();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(page.viewportSize()!.height * 0.8);
    expect(await restOpacity(page)).toBeGreaterThan(0.95);
    await expect(page.locator('#hero .btn').first()).toBeInViewport();
  });

  test('@home-zoom an anchor link past the pin lands on its section and the hero is finished', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs') || info.project.name.startsWith('reduced'), 'motion projects only');
    test.skip(!info.project.name.includes('1440'), 'one wide project');
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1200);
    // The rail stays out of the way of the huge name: it appears once the zoom has resolved.
    await expect(page.locator('nav[aria-label="Sections"]')).toBeHidden();
    await page.evaluate(() => scrollTo(0, innerHeight * 1.4));
    await expect(page.locator('nav[aria-label="Sections"]')).toBeVisible();
    await page.locator('nav[aria-label="Sections"] a[href="#work"]').click();
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('work')!.getBoundingClientRect().top)), { timeout: 6000 }).toBeLessThan(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test('@home-zoom the pin leaves the ScrollTrigger count unchanged over five round trips', async ({ page }, info) => {
    test.skip(!info.project.name.includes('1440'), 'one wide project');
    test.skip(info.project.name.startsWith('reduced'), 'motion only');
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(600);
    const n0 = await scrollTriggers(page);
    for (let i = 0; i < 5; i++) {
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
      await expect(page).toHaveURL(/\/projects$/);
      await settled(page);
      await page.getByRole('link', { name: 'Mohammad Hamza' }).click();
      await expect(page).toHaveURL(/\/$/);
      await settled(page);
      await page.waitForTimeout(500);
    }
    expect(await scrollTriggers(page)).toBe(n0);
    expect(await page.locator('.pin-spacer').count()).toBeGreaterThanOrEqual(3);
  });

  test('@home-zoom reduced motion and no script show the final hero: no pin, normal name, everything visible', async ({ page }, info) => {
    test.skip(!(info.project.name.startsWith('reduced') || info.project.name.startsWith('nojs')), 'reduced and no-JS projects only');
    await page.goto('/');
    if (!info.project.name.startsWith('nojs')) await waitReady(page);
    await page.waitForTimeout(500);
    const vw = page.viewportSize()!.width;
    expect(await h1Width(page)).toBeLessThan(vw * 0.95);
    expect(await restOpacity(page)).toBe(1);
    expect(await page.locator('.pin-spacer').count()).toBe(0);
    await expect(page.locator('.s1__strip')).toBeHidden();
    await expect(page.locator('#hero .btn').first()).toBeInViewport();
  });
});
