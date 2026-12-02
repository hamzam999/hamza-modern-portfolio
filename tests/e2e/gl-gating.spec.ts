import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

// The WebGL canvas exists only on desktop + motion + WebGL + no Save-Data (html.gl-ok, set by the head script).
test.describe('@gl', () => {
  test('@gl no canvas and no GL chunk with reduced motion', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const urls: string[] = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('gl-ok'))).toBe(false);
    await expect(page.locator('.gl-canvas')).toHaveCount(0);
    expect(urls.filter((u) => /runtime-.*\.js/.test(u))).toEqual([]);
    await ctx.close();
  });

  test('@gl no canvas with saveData', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' }, configurable: true });
    });
    const page = await ctx.newPage();
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('gl-ok'))).toBe(false);
    await expect(page.locator('.gl-canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await ctx.close();
  });

  test('@gl no canvas at 390 px', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('gl-ok'))).toBe(false);
    await expect(page.locator('.gl-canvas')).toHaveCount(0);
    await ctx.close();
  });

  test('@gl page without WebGL still renders (canvas absent, no errors)', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...a: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return (orig as (...x: unknown[]) => unknown).call(this, type, ...a) as never;
      } as typeof orig;
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(1000);
    await expect(page.locator('.gl-canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
    await ctx.close();
  });
});
