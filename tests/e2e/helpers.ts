import { expect, type Page } from '@playwright/test';

type EngineHook = { booted: boolean; scrollTriggers: () => number; path: () => string };
declare global {
  interface Window {
    __engine?: EngineHook;
  }
}

/** Wait until the engine finished booting and the loader is gone (e2e build exposes window.__engine). */
export async function waitReady(page: Page) {
  await page.waitForFunction(() => window.__engine?.booted === true);
  await expect(page.locator('#loader')).toBeHidden({ timeout: 6000 });
}

export const scrollTriggers = (page: Page) => page.evaluate(() => window.__engine!.scrollTriggers());

/** Routes in the new site. */
export const ROUTES = ['/', '/projects', '/projects/navig', '/projects/unified-trading-crm', '/no-such-page'] as const;

/** Scroll through the page once so one-shot reveals fire. */
export async function scrollAll(page: Page, step = 450) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += step) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(40);
  }
}

/** Wait until a page transition finished (curtain hidden); clicks during a transition are ignored by design. */
export const settled = (page: Page) =>
  expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 8000 }).toBe('hidden');
