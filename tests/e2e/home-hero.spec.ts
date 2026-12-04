import { expect, test, type Page } from '@playwright/test';
import { scrollTriggers, settled, waitReady } from './helpers';

// The hero letters intro (src/motion/home.ts heroIntro, Hero.tsx): the name is real text, one span per letter, scattered at first paint and
// flying into place; it must fit the viewport at every size, with HAMZA set larger than MOHAMMAD so both lines are about equally wide.
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
  { w: 375, h: 667 },
];

/** Layout geometry (offsets ignore transforms, so it is the same scattered or landed): width and font size of each line, and the h1 box. */
const geometry = (page: Page) =>
  page.evaluate(() => {
    const h1 = document.querySelector<HTMLElement>('#hero h1')!;
    const lines = [...h1.querySelectorAll<HTMLElement>('.ln')].map((ln) => {
      const ch = [...ln.querySelectorAll<HTMLElement>('.ch')];
      const first = ch[0]!;
      const last = ch[ch.length - 1]!;
      return { width: last.offsetLeft + last.offsetWidth - first.offsetLeft, font: parseFloat(getComputedStyle(ln).fontSize), n: ch.length };
    });
    const r = h1.getBoundingClientRect();
    return { lines, left: r.left, right: r.right, over: document.documentElement.scrollWidth - innerWidth };
  });

async function expectBalanced(page: Page) {
  const g = await geometry(page);
  const vw = page.viewportSize()!.width;
  const [a, b] = g.lines;
  expect(a!.n).toBe(8);
  expect(b!.n).toBe(5);
  const ratio = b!.width / a!.width;
  expect(ratio, `HAMZA / MOHAMMAD width ${b!.width.toFixed(0)} / ${a!.width.toFixed(0)}`).toBeGreaterThan(0.85);
  expect(ratio).toBeLessThan(1.15);
  expect(b!.font).toBeGreaterThan(a!.font);
  expect(g.left).toBeGreaterThanOrEqual(0);
  expect(g.right).toBeLessThanOrEqual(vw);
  expect(g.over).toBeLessThanOrEqual(0);
}

test.describe('@home-hero', () => {
  test('@home-hero the name fits and is balanced at every size, at the first frame and after the intro', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'sets its own viewports');
    for (const s of SIZES) {
      await page.setViewportSize({ width: s.w, height: s.h });
      await page.goto('/', { waitUntil: 'commit' });
      await page.waitForSelector('#hero h1 .ch');
      await expectBalanced(page); // first frame: the letters are still scattered, the layout box is final
      await waitReady(page);
      await page.waitForTimeout(3800);
      await expectBalanced(page);
      const done = await page.locator('#hero h1 .ch').evaluateAll((els) => els.every((e) => getComputedStyle(e).transform === 'none' && getComputedStyle(e).filter === 'none'));
      expect(done, `letters at their natural place at ${s.w}`).toBe(true);
      const g = await page.locator('#hero h1').evaluate((h) => {
        const r = h.getBoundingClientRect();
        const l2 = h.querySelector('.l2')!.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, l2r: l2.right, vh: innerHeight };
      });
      expect(g.l2r).toBeLessThanOrEqual(s.w);
      expect(g.bottom).toBeLessThanOrEqual(g.vh * 1.6);
    }
  });

  test('@home-hero the letters start scattered inside the hero, are real text and land exactly where reduced motion puts them', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'one wide project');
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForSelector('#hero h1 .ch');
    const first = await page.locator('#hero h1 .ch').evaluateAll((els) => els.map((e) => getComputedStyle(e).transform));
    expect(first.filter((t) => t !== 'none').length).toBeGreaterThanOrEqual(10);
    await expect(page.locator('#hero h1')).toHaveAttribute('aria-label', /Mohammad Hamza/);
    expect(await page.locator('#hero h1 .ch[aria-hidden="true"]').count()).toBe(13);
    expect((await page.locator('#hero h1').innerText()).replace(/\s+/g, ' ').trim()).toMatch(/^MOHAMMAD HAMZA/);
    await waitReady(page);
    await page.waitForTimeout(3800);
    const rects = () => page.locator('#hero h1 .ch').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top]; }));
    const moved = await rects();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.waitForTimeout(800);
    const still = await rects();
    still.forEach((p, i) => {
      expect(Math.abs(p[0]! - moved[i]![0]!)).toBeLessThan(1);
      expect(Math.abs(p[1]! - moved[i]![1]!)).toBeLessThan(1);
    });
  });

  test('@home-hero the rest of the hero fades up after the letters land, and a scroll finishes the intro at once', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'one wide project');
    await page.goto('/');
    await waitReady(page);
    const cta = page.locator('#hero .cta');
    await page.waitForTimeout(300);
    expect(Number(await cta.evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.5);
    await page.waitForTimeout(3800);
    expect(Number(await cta.evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
    await expect(page.locator('#hero .lead')).toBeVisible();
    // Scroll early on a second load: everything is final at once.
    await page.reload();
    await waitReady(page);
    await page.waitForTimeout(250);
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(150);
    expect(Number(await cta.evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
    expect(await page.locator('#hero h1 .ch').evaluateAll((els) => els.every((e) => getComputedStyle(e).transform === 'none'))).toBe(true);
  });

  test('@home-hero no console errors and no layout shift while the intro plays', async ({ page }, info) => {
    test.skip(!/^(desktop-1440|mobile-390)$/.test(info.project.name), 'two representative sizes');
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(3000);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('@home-hero the ScrollTrigger count is unchanged over five home and projects round trips', async ({ page }, info) => {
    test.skip(!info.project.name.includes('1440') || info.project.name.startsWith('reduced') || info.project.name.startsWith('nojs'), 'one wide motion project');
    test.setTimeout(60_000); // ten page wipes, each now holds the "ready in N ms" label for a beat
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
  });

  test('@home-hero reduced motion and no script show the final name and all hero content', async ({ page }, info) => {
    test.skip(!(info.project.name.startsWith('reduced') || info.project.name.startsWith('nojs')), 'reduced and no-JS projects only');
    await page.goto('/');
    if (!info.project.name.startsWith('nojs')) await waitReady(page);
    await page.waitForTimeout(500);
    await expectBalanced(page);
    expect(await page.locator('#hero h1 .ch').evaluateAll((els) => els.every((e) => getComputedStyle(e).transform === 'none' && getComputedStyle(e).filter === 'none'))).toBe(true);
    for (const sel of ['.s1__role', '.lead', '.chips', '.cta']) {
      expect(Number(await page.locator(`#hero ${sel}`).evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
    }
    await expect(page.locator('#hero .btn').first()).toBeInViewport();
    const wipe = await page.locator('#hero .l2').evaluate((e) => getComputedStyle(e, '::before').transform);
    expect(wipe === 'none' || wipe === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true);
  });
});
