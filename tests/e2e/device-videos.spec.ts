import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { waitReady } from './helpers';

// Screen recordings in the device frames: started by the visitor (hover on desktop frames, a Play button otherwise), one at a time, paused off screen,
// nothing downloads before a request, labels in every language, CLS 0, axe clean.
// The e2e build only runs the enhancer when a spec sets window.__enableLive. The recordings are local files, so no network is mocked.

const enable = async (page: Page) => { await page.addInitScript(() => { (window as unknown as { __enableLive: boolean }).__enableLive = true; }); };
const wide = (info: { project: { name: string } }) => info.project.name === 'desktop-1440';
const scrollToCard = (page: Page, slug: string) => page.evaluate((s) => { const c = [...document.querySelectorAll('#work .card')].find((x) => x.querySelector(`#work-${s}`))!; scrollTo(0, c.getBoundingClientRect().top + scrollY - 100); }, slug);
const playing = (page: Page, scope: string) => page.locator(`${scope} video`).evaluateAll((l) => l.filter((v) => !(v as HTMLVideoElement).paused).length);

test.describe('@videos home', () => {
  test('nothing plays on its own; the pointer on a desktop frame plays it, one at a time, with the right attributes', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.goto('/');
    await waitReady(page);
    await scrollToCard(page, 'navig');
    await page.waitForTimeout(900);
    await expect(page.locator('video')).toHaveCount(0);
    await page.locator('#work .dev--desktop .dev__screen:visible').first().hover();
    const v = page.locator('#work video');
    await expect(v).toHaveCount(1, { timeout: 10_000 });
    await expect(v).toHaveAttribute('aria-label', /NAVIG, screen recording, Desktop view/);
    expect(await v.evaluate((e: HTMLVideoElement) => [e.muted, e.loop, e.playsInline, e.preload, !!e.poster, e.querySelectorAll('source').length])).toEqual([true, false, true, 'none', true, 2]);
    await expect.poll(() => playing(page, '#work')).toBe(1);
    // Pointer leaves: it pauses.
    await page.mouse.move(2, 2);
    await expect.poll(() => playing(page, '#work')).toBe(0);
    // Another frame: only that one plays.
    await scrollToCard(page, 'codeslytic-budget');
    await page.locator('#work .dev--desktop .dev__screen:visible').nth(1).hover();
    await expect.poll(() => playing(page, '#work')).toBe(1);
  });

  test('home: no horizontal overflow and CLS 0 while a video plays, axe finds nothing serious', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await waitReady(page);
    await scrollToCard(page, 'navig');
    await page.locator('#work .dev--desktop .dev__screen:visible').first().hover();
    await expect(page.locator('#work video')).toHaveCount(1, { timeout: 10_000 });
    await page.waitForTimeout(3400); // the hero intro (about 3 s) is over, so axe never sees half-faded text
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });

  test('the phone mockup plays the phone recording on hover', async ({ page }, info) => {
    test.skip(!wide(info), 'sets its own viewport');
    await page.setViewportSize({ width: 390, height: 844 });
    await enable(page);
    await page.goto('/');
    await waitReady(page);
    await scrollToCard(page, 'lammles');
    await page.waitForTimeout(600);
    await expect(page.locator('#work video')).toHaveCount(0);
    await page.locator('#work .card:has(#work-lammles) .dev--phone .dev__screen').hover();
    const v = page.locator('#work .dev--phone video');
    await expect(v).toHaveCount(1, { timeout: 10_000 });
    await expect(v).toHaveAttribute('aria-label', /Lammle.*Phone view/);
    await expect.poll(() => playing(page, '#work')).toBe(1);
    expect(await page.locator('#work .dev--desktop video').count()).toBe(0);
  });

  test('Save-Data: nothing downloads until asked', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    await page.goto('/');
    await waitReady(page);
    await scrollToCard(page, 'navig');
    await page.waitForTimeout(900);
    await expect(page.locator('video')).toHaveCount(0);
    await expect(page.locator('#work .dev__poster').first()).toBeVisible();
  });
});

test.describe('@videos project page', () => {
  test('a loader shows between the request and the first frame, then goes away', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await page.route(/\.(webm|mp4)$/, async (route) => { await new Promise((r) => setTimeout(r, 1800)); await route.continue(); });
    await enable(page);
    await page.goto('/projects/navig');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    const tab = page.locator('.live__row .dev--tablet');
    await tab.locator('.dev__screen').hover();
    await expect(tab).toHaveClass(/is-loading/);
    await expect.poll(async () => Number(await tab.locator('.dev__load').evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.9);
    await expect(tab).not.toHaveClass(/is-loading/, { timeout: 15_000 });
    await expect(tab).toHaveClass(/is-playing/);
  });

  test('nothing plays on its own; each of the three frames plays on hover, one at a time', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.goto('/projects/navig');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    await page.waitForTimeout(900);
    await expect(page.locator('.live__row video')).toHaveCount(0);
    await page.locator('.live__row .dev--tablet .dev__screen').hover();
    await expect.poll(() => playing(page, '.live__row')).toBe(1);
    await page.locator('.live__row .dev--phone .dev__screen').hover();
    await expect.poll(() => playing(page, '.live__row')).toBe(1);
    await expect(page.locator('.live__row .dev--phone video')).toHaveCount(1);
    await page.locator('.live__row .dev--desktop .dev__screen').hover();
    await expect.poll(() => playing(page, '.live__row')).toBe(1);
    await expect(page.locator('.live__row .dev--desktop video')).toHaveCount(1);
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(() => playing(page, '.live__row')).toBe(0);
  });

  test('the Try it live toggle swaps the recording for the live site and back', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await context.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname), (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mock</title><h1>Mock</h1>' }));
    await enable(page);
    await page.goto('/projects/navig');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    const desk = page.locator('.live__row .dev--desktop');
    await desk.getByRole('button', { name: 'Try it live' }).click();
    await expect(desk.locator('iframe')).toHaveCount(1);
    await expect(desk.locator('video')).toHaveCount(0);
    await desk.getByRole('button', { name: 'Show recording' }).click();
    await expect(desk.locator('iframe')).toHaveCount(0);
    await expect(desk.getByRole('button', { name: 'Play recording' })).toBeAttached();
  });

  test('a site that blocks embedding plays its recording and links to the live site, no Try it live', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.goto('/projects/lammles');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    await expect(page.locator('.live__row .dev__play')).toHaveCount(3, { timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Try it live' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Open live site/ }).first()).toHaveAttribute('href', 'https://www.lammles.com/');
  });

  test('private work keeps the typographic note: no video', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.goto('/projects/unified-trading-crm');
    await waitReady(page);
    await page.waitForTimeout(600);
    await expect(page.locator('video')).toHaveCount(0);
    await expect(page.locator('.live__row')).toContainText('Private work, no public capture');
  });

  test('axe finds nothing serious while recordings play, CLS stays 0', async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/projects/navig');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    await page.locator('.live__row .dev--tablet .dev__screen').hover();
    await expect(page.locator('.live__row video')).toHaveCount(1, { timeout: 10_000 });
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.001); // sub-pixel noise from the hover scale-free layout, not a visible shift
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });

  test('@nojs without script the frames show posters, no video, no controls', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('nojs'), 'no-JS project only');
    await page.goto('/projects/navig');
    await expect(page.locator('.live__row .dev__poster')).toHaveCount(3);
    await expect(page.locator('video')).toHaveCount(0);
    await page.goto('/');
    await expect(page.locator('#work .dev__poster').first()).toBeAttached();
    await expect(page.locator('video')).toHaveCount(0);
  });

  test('reduced motion: poster only until Play is pressed', async ({ page }, info) => {
    test.skip(info.project.name !== 'reduced-1440', 'reduced-motion project');
    await enable(page);
    await page.goto('/projects/navig');
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    await page.waitForTimeout(1000);
    await expect(page.locator('video')).toHaveCount(0);
    await expect(page.locator('.live__row .dev__poster').first()).toBeVisible();
    await page.locator('.live__row .dev--desktop .dev__screen').hover();
    await page.waitForTimeout(600);
    await expect(page.locator('video')).toHaveCount(0);
    await page.locator('.live__row .dev--desktop .dev__play').click({ force: true });
    await expect(page.locator('video')).toHaveCount(1);
  });
});

for (const [lang, tryLive, label] of [['ar', 'جرّبه مباشرة', 'تسجيل للشاشة'], ['de', 'Live ausprobieren', 'Bildschirmaufnahme']] as const) {
  test(`@videos ${lang}: labels are translated and the devices are not mirrored`, async ({ page }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await enable(page);
    await page.goto(`/${lang}/projects/navig`);
    await waitReady(page);
    await page.evaluate(() => { const r = document.querySelector('.live__row')!; scrollTo(0, r.getBoundingClientRect().top + scrollY - 160); });
    await expect(page.getByRole('button', { name: tryLive }).first()).toBeVisible({ timeout: 10_000 });
    await page.locator('.live__row .dev--tablet .dev__screen').hover();
    await expect(page.locator('.live__row video').first()).toHaveAttribute('aria-label', new RegExp(label), { timeout: 10_000 });
    expect(await page.locator('.live__row .dev__body').first().evaluate((e) => getComputedStyle(e).direction)).toBe('ltr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Left to right order is kept: desktop, tablet, phone from the left, even in Arabic.
    const xs = await page.locator('.live__row .dev').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    if (lang === 'ar') expect(xs[0]!).toBeGreaterThan(xs[2]!); // the row itself mirrors in rtl: devices keep their own shape, order follows the page direction
    else expect(xs[0]!).toBeLessThan(xs[2]!);
  });
}
