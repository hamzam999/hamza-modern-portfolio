import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type BrowserContext } from '@playwright/test';
import { waitReady } from './helpers';

// Device frames and live previews (P3). The iframe targets are mocked: no spec here depends on the internet.
// The e2e build only mounts live iframes and videos when a spec sets window.__enableLive. Iframes mount on "Try it live" (a recording plays on hover or its Play button).

const tryAll = async (page: Page) => { const n = await page.locator('.live__row .dev__try').count(); for (let i = 0; i < n; i++) await page.locator('.live__row .dev__try').nth(i).click(); };

const MOCK = '<!doctype html><meta charset="utf-8"><title>Mock site</title><body style="margin:0;height:4000px;background:linear-gradient(#eef,#fee)"><h1>Mock site</h1></body>';

async function mockWeb(context: BrowserContext) {
  await context.addInitScript(() => { (window as unknown as { __enableLive: boolean }).__enableLive = true; });
  await context.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname), (route) => route.fulfill({ contentType: 'text/html', body: MOCK }));
}

const wide = (info: { project: { name: string } }) => info.project.name === 'desktop-1440';

function trackConsole(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errors.push(m.text()); });
  return errors;
}

async function openCase(page: Page, slug = 'navig') {
  await page.goto(`/projects/${slug}`);
  await waitReady(page);
  await page.locator('.live__row').scrollIntoViewIfNeeded();
}

test.describe('@devframes project page', () => {
  test('three frames, "Try it live" mounts the iframes with the safe attributes', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    const errors = trackConsole(page);
    await openCase(page);
    await expect(page.locator('.live__row .dev')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Try it live' })).toHaveCount(3);
    await expect(page.locator('.live__row iframe')).toHaveCount(0); // the recording plays first
    await tryAll(page);
    await expect(page.locator('.live__row iframe')).toHaveCount(3, { timeout: 10_000 });
    for (const f of await page.locator('.live__row iframe').all()) {
      await expect(f).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
      await expect(f).toHaveAttribute('referrerpolicy', 'no-referrer');
      await expect(f).toHaveAttribute('loading', 'lazy');
      await expect(f).toHaveAttribute('title', /NAVIG, live site at \d+ pixels wide/);
    }
    const widths = await page.locator('.live__row .dev__stage').evaluateAll((els) => els.map((e) => Math.round(parseFloat(getComputedStyle(e).width))));
    expect(widths).toEqual([1440, 834, 440]);
    expect(errors).toEqual([]);
  });

  test('hover scales a device to 1.25 and dims the others', async ({ page, context }, info) => {
    test.skip(!wide(info), 'hover needs a pointer');
    await mockWeb(context);
    await openCase(page);
    const tablet = page.locator('.live__row .dev--tablet');
    await tablet.locator('.dev__body').hover();
    await expect.poll(() => tablet.evaluate((e) => getComputedStyle(e).scale)).toBe('1.25');
    expect(await page.locator('.live__row .dev--desktop').evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(1);
    expect(await tablet.evaluate((e) => Number(getComputedStyle(e).zIndex))).toBeGreaterThan(1);
  });

  test('Expand focuses a device (about 1.6), Close and Escape put it back', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    await openCase(page);
    const desk = page.locator('.live__row .dev--desktop');
    const btn = desk.getByRole('button', { name: /expand desktop preview/i });
    await btn.click();
    await expect(desk).toHaveClass(/is-focused/);
    await expect.poll(() => desk.evaluate((e) => Number(getComputedStyle(e).scale))).toBeGreaterThan(1.25);
    const close = desk.getByRole('button', { name: /close desktop preview/i });
    await expect(close).toBeVisible();
    // The focused device stays inside the row: never wider than the viewport.
    const box = await desk.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
    await close.click();
    await expect(desk).not.toHaveClass(/is-focused/);
    await btn.click();
    await expect(desk).toHaveClass(/is-focused/);
    await page.keyboard.press('Escape');
    await expect(desk).not.toHaveClass(/is-focused/);
    await expect(page.getByRole('button', { name: /expand desktop preview/i })).toBeFocused();
  });

  test('keyboard: Tab reaches the frame controls, Enter toggles, Skip leaves the iframe', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    await openCase(page);
    const desk = page.locator('.live__row .dev--desktop');
    await desk.getByRole('button', { name: 'Try it live' }).click();
    await expect(desk.locator('iframe')).toHaveCount(1, { timeout: 10_000 });
    await desk.getByRole('button', { name: 'Skip live preview' }).focus();
    await expect.poll(() => desk.evaluate((e) => getComputedStyle(e).scale)).toBe('1.25'); // focus scales like hover
    await page.keyboard.press('Tab');
    await expect(desk.getByRole('button', { name: /expand desktop preview/i })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(desk).toHaveClass(/is-focused/);
    await page.keyboard.press('Escape');
    await expect(desk).not.toHaveClass(/is-focused/);
    await desk.getByRole('button', { name: 'Skip live preview' }).press('Enter');
    expect(await desk.evaluate((e) => e.contains(document.activeElement))).toBe(false);
  });

  test('a site that blocks embedding shows its capture, a label and an Open live site link', async ({ page, context }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'script off is covered below');
    await mockWeb(context);
    await page.goto('/projects/lammles');
    await waitReady(page);
    await page.locator('.live__row').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await expect(page.locator('.live__row iframe')).toHaveCount(0);
    await expect(page.locator('.live__row .dev__poster')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Try it live' })).toHaveCount(0);
    await expect(page.locator('.live__row')).toContainText('This site blocks embedding');
    await expect(page.getByRole('link', { name: /Open live site/ }).first()).toHaveAttribute('href', 'https://www.lammles.com/');
  });

  test('private work shows labelled frames and no link', async ({ page, context }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'script off is covered below');
    await mockWeb(context);
    await page.goto('/projects/unified-trading-crm');
    await expect(page.locator('.live__row .dev')).toHaveCount(3);
    await expect(page.locator('.live__row iframe')).toHaveCount(0);
    await expect(page.locator('.live__row')).toContainText('Private work, no public capture');
    await expect(page.locator('.live__row').getByRole('link', { name: /Open live site/ })).toHaveCount(0);
  });

  test('@nojs without script the frames hold static captures and no controls', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('nojs'), 'no-JS project only');
    await page.goto('/projects/navig');
    await expect(page.locator('.live__row .dev')).toHaveCount(3);
    await expect(page.locator('.live__row .dev__poster')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Try it live' })).toHaveCount(0);
    await expect(page.locator('.live__row iframe')).toHaveCount(0);
    await expect(page.locator('.live__row .dev__tools').first()).toBeHidden();
    await page.goto('/');
    await expect(page.locator('#work iframe')).toHaveCount(0);
  });

  test('reduced motion: no scale animation, the state changes at once', async ({ page, context }, info) => {
    test.skip(info.project.name !== 'reduced-1440', 'reduced-motion project');
    await mockWeb(context);
    await openCase(page);
    const desk = page.locator('.live__row .dev--desktop');
    expect(await desk.evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration))).toBeLessThan(0.001);
    await desk.getByRole('button', { name: /expand desktop preview/i }).click();
    expect(await desk.evaluate((e) => Number(getComputedStyle(e).scale))).toBeGreaterThan(1.25); // instant: no wait
  });

  test('layout shift stays 0 and axe finds no serious issue (live frames mounted)', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean; sources?: { node?: Node }[] }[]) if (!e.hadRecentInput) { (window as unknown as { __cls: number }).__cls += e.value; (window as unknown as { __src: string[] }).__src = [...((window as unknown as { __src?: string[] }).__src ?? []), (e.sources ?? []).map((s) => (s.node as HTMLElement)?.className ?? '').join(',')]; } }).observe({ type: 'layout-shift', buffered: true });
    });
    await openCase(page);
    await tryAll(page);
    await expect(page.locator('.live__row iframe')).toHaveCount(3, { timeout: 10_000 });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); // focus and hover dim the other frames
    await page.mouse.move(2, 2);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { __src?: string[] }).__src ?? [])).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });

  test.describe('390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('no horizontal overflow at 390 and the frames stack', async ({ page, context }, info) => {
    test.skip(!wide(info), 'runs once, at a 390 px viewport');
    await mockWeb(context);
    await openCase(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const tops = await page.locator('.live__row .dev').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
    expect(tops[0]!).toBeLessThan(tops[1]!);
    expect(tops[1]!).toBeLessThan(tops[2]!);
    await expect(page.locator('.live__row .dev__expand').first()).toBeHidden();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
  });
});

test.describe('@devframes home', () => {
  test('poster first, then one live iframe at a time on request, and a way to skip it', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    const errors = trackConsole(page);
    await page.goto('/');
    await waitReady(page);
    await expect(page.locator('#work .dev__poster').first()).toBeAttached();
    await page.evaluate(() => { const c = document.querySelector('#work .card')!; scrollTo(0, c.getBoundingClientRect().top + scrollY - 120); });
    await page.waitForTimeout(800);
    await expect(page.locator('#work iframe')).toHaveCount(0); // nothing is live until asked
    const navig = page.locator('#work .card', { has: page.locator('#work-navig') });
    await navig.getByRole('button', { name: 'Try it live' }).click();
    await expect(page.locator('#work iframe')).toHaveCount(1, { timeout: 10_000 });
    await expect(page.locator('#work iframe').first()).toHaveAttribute('title', 'NAVIG, live site preview');
    await expect(page.locator('#work iframe').first()).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
    // Another card goes live: the NAVIG iframe goes back to its recording.
    await page.evaluate(() => { const c = [...document.querySelectorAll('#work .card')].find((x) => x.querySelector('#work-gesim'))!; scrollTo(0, c.getBoundingClientRect().top + scrollY - 100); });
    const gesim = page.locator('#work .card', { has: page.locator('#work-gesim') });
    await gesim.getByRole('button', { name: 'Try it live' }).click();
    await expect.poll(() => page.locator('#work iframe').evaluateAll((l) => l.map((f) => f.getAttribute('title')))).toEqual(['GeSIM, live site preview']);
    await expect(navig.getByRole('button', { name: 'Try it live' })).toBeVisible();
    const skip = page.getByRole('button', { name: 'Skip live preview' });
    await skip.focus();
    await skip.press('Enter');
    expect(await page.evaluate(() => document.activeElement?.closest('.dev'))).toBeNull();
    // Back to the recording.
    await gesim.getByRole('button', { name: 'Show recording' }).click();
    await expect(page.locator('#work iframe')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test.describe('390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('home has no horizontal overflow at 390 and keeps the phone frame', async ({ page, context }, info) => {
    test.skip(!wide(info), 'runs once, at a 390 px viewport');
    await mockWeb(context);
    await page.goto('/');
    await waitReady(page);
    await page.locator('#work').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('#work .dev--phone').first()).toBeVisible();
    await expect(page.locator('#work .dev--lg').first()).toBeHidden();
  });
  });

  test('axe finds no serious issue on home with a live frame mounted', async ({ page, context }, info) => {
    test.skip(!wide(info), 'desktop layout');
    await mockWeb(context);
    await page.goto('/');
    await waitReady(page);
    await page.evaluate(() => { const c = document.querySelector('#work .card')!; scrollTo(0, c.getBoundingClientRect().top + scrollY - 120); });
    await page.locator('#work .card').first().getByRole('button', { name: 'Try it live' }).click();
    await expect(page.locator('#work iframe')).toHaveCount(1, { timeout: 10_000 });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
});
