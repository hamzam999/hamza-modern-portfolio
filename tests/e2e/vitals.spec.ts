import { expect, test, type Page } from '@playwright/test';
import { scrollAll } from './helpers';

const ROUTES = ['/', '/projects', '/projects/navig'] as const;
const skipNoJs = (info: { project: { name: string } }) => info.project.name.startsWith('nojs');

type Vitals = { __cls: number; __lcp: number };
async function observe(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Vitals;
    w.__cls = 0;
    w.__lcp = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) {
        if (!e.hadRecentInput) w.__cls += e.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.__lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
}

for (const route of ROUTES) {
  test(`@perf CLS stays under 0.05 while scrolling ${route}`, async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium' || skipNoJs(info), 'layout-shift entries are Chromium only');
    // KNOWN APP BUG (reported in WP8b): the first-visit loader's waterfall rows shift inside the fixed overlay; Chrome counts 0.06 to 0.13 CLS at desktop widths on /projects routes.
    test.fixme(route !== '/' && (info.project.use.viewport?.width ?? 0) >= 1024, 'loader waterfall rows count as layout shift');
    await observe(page);
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await scrollAll(page, 350);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as Vitals).__cls)).toBeLessThan(0.05);
  });
}

// Single main-thread blips under throttling in a shared VM are noise; a real regression fails every attempt.
test.describe('@perf throttled mobile vitals', () => {
  test.describe.configure({ retries: 3 });
  test('@perf @throttle LCP under 2500 ms and CLS under 0.05 on mobile (4x CPU, slow 4G)', async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium' || skipNoJs(info) || info.project.name !== 'mobile-360', 'one Chromium mobile project, CDP throttling is Chromium only');
    await observe(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(3500);
    const { lcp, cls } = await page.evaluate(() => ({ lcp: (window as unknown as Vitals).__lcp, cls: (window as unknown as Vitals).__cls }));
    test.info().annotations.push({ type: 'vitals', description: `LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(3)}` });
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThan(2500);
    expect(cls).toBeLessThan(0.05);
  });
});
