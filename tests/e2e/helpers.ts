import { expect, type Page } from '@playwright/test';

type EngineHook = { booted: boolean; scrollTriggers: () => number; path: () => string };
declare global {
  interface Window {
    __engine?: EngineHook;
  }
}

/** Wait until the engine finished booting (e2e build exposes window.__engine). */
export async function waitReady(page: Page) {
  await page.waitForFunction(() => window.__engine?.booted === true);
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

/**
 * Wait until a subtree stops animating: every element's colours, opacity and transform are identical in two samples 250 ms apart
 * (GSAP tweens are invisible to `getAnimations()`). Axe samples colours, so a contrast test must not read mid-fade values.
 */
export async function settleSubtree(page: Page, selector: string) {
  const sample = () =>
    page.evaluate((sel) => {
      const root = document.querySelector(sel);
      if (!root) return '';
      return [root, ...root.querySelectorAll('*')]
        .map((e) => {
          const s = getComputedStyle(e);
          return `${s.color}|${s.backgroundColor}|${s.opacity}|${s.transform}|${e.getBoundingClientRect().width.toFixed(1)}`;
        })
        .join(';');
    }, selector);
  let prev = await sample();
  await expect
    .poll(async () => {
      await page.waitForTimeout(250);
      const next = await sample();
      const same = next === prev;
      prev = next;
      return same;
    }, { timeout: 8000 })
    .toBe(true);
}
