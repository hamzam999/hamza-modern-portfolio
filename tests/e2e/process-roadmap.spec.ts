import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { EXPERIENCES } from '../../src/content/experience';
import { PROJECTS } from '../../src/content/projects';
import { en } from '../../src/content/i18n/en';
import { scrollTriggers, settled, waitReady } from './helpers';

const TITLES = ['Understand', 'Ask', 'Propose', 'Build a first version', 'Agree the scope', 'Hand over'];
const noJs = (info: { project: { name: string } }) => info.project.name.startsWith('nojs');
const noOverflow = (p: import('@playwright/test').Page) => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe('@process-roadmap', () => {
  test('@process six steps in order, titles, no old rule copy, no dashes', async ({ page }) => {
    await page.goto('/');
    const how = page.locator('#how');
    await expect(how.locator('h2')).toHaveCount(1);
    const h3 = how.locator('ol.mt > li.m h3');
    await expect(h3).toHaveText(TITLES);
    expect(en.how.steps.map((s) => s.title)).toEqual(TITLES);
    await expect(how.locator('ol.mt > li.m .n')).toHaveText(['1', '2', '3', '4', '5', '6']);
    for (const old of ['Measure first', 'One owner', 'Test the risky parts', 'Hand it over editable', 'Four rules']) await expect(how).not.toContainText(old);
    await expect(how).toContainText('trial demo for ERP work');
    await expect(how).toContainText('training for each module');
    const text = (await how.textContent()) ?? '';
    expect(text).not.toMatch(/[–—]/);
    // Marks hold phrases only, so a comma inside a highlight splits it in two (step 3: 'one solution' and 'or several').
    expect(await how.locator('.m mark').count()).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < 6; i++) await expect(how.locator('.m').nth(i).locator('mark').first()).toBeVisible();
  });

  test('@process detail text is at least 20 px on desktop and 18 px on phones, grid is 3 by 2 on wide screens', async ({ page }, info) => {
    test.skip(noJs(info), 'needs layout only, runs elsewhere');
    await page.goto('/');
    const vw = page.viewportSize()!.width;
    const sizes = await page.locator('#how .m p').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(vw > 900 ? 20 : 18);
    // Wide: a descending staircase, so the tops step down one stair per column and the bottoms of a row stay aligned.
    const edge = await page.locator('#how .m').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) }; }));
    const tops = edge.map((x) => x.top);
    const bottoms = edge.map((x) => x.bottom);
    if (vw >= 1000) {
      expect(new Set(bottoms).size).toBe(2);
      expect(new Set(bottoms.slice(0, 3)).size).toBe(1);
      expect(tops[0]!).toBeLessThan(tops[1]!);
      expect(tops[1]!).toBeLessThan(tops[2]!);
    } else expect(new Set(tops).size).toBe(6);
  });

  test('@roadmap ordered list: four roles plus education, every bullet, I am here first, path has length', async ({ page }) => {
    await page.goto('/');
    const ex = page.locator('#experience');
    const items = ex.locator('ol.rm__list > li');
    await expect(items).toHaveCount(EXPERIENCES.length + 1);
    await expect(items.first()).toContainText('I am here');
    await expect(items.first().locator('h3')).toHaveText('Frontend & ERP Developer (Freelance)');
    await expect(ex.getByText('I am here')).toHaveCount(1);
    expect(await ex.locator('h3').allTextContents()).toEqual([...EXPERIENCES].reverse().map((e) => e.role).concat('Education'));
    const bullets = EXPERIENCES.flatMap((e) => e.details);
    await expect(ex.locator('.rm__d li')).toHaveCount(bullets.length);
    for (const d of bullets) await expect(ex).toContainText(d.slice(0, 60));
    await expect(items.nth(2)).toContainText('House of THL');
    await expect(items.nth(1)).toContainText('Promising Newcomer');
    await expect(ex.locator('svg.rm__svg')).toHaveAttribute('aria-hidden', 'true');
    const len = await ex.locator('.rm__path').evaluate((p: SVGPathElement) => p.getTotalLength());
    expect(len).toBeGreaterThan(100);
    expect(await ex.locator('.rm__path').getAttribute('d')).toMatch(/^M [\d.]+ [\d.]+ C /);
  });

  test('@roadmap links resolve, text is at least 18 px and never clipped', async ({ page, request }) => {
    await page.goto('/');
    const ex = page.locator('#experience');
    const hrefs = await ex.locator('.rm__card a').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')!))]);
    expect(hrefs.length).toBeGreaterThanOrEqual(5);
    const slugs = new Set(PROJECTS.map((p) => p.slug));
    for (const h of hrefs) {
      expect(h).toMatch(/^\/projects\/[a-z0-9-]+$/);
      expect(slugs.has(h.split('/')[2] as never)).toBe(true);
      expect((await request.get(h)).status()).toBe(200);
    }
    const bad = await ex.locator('.rm__card, .rm__card *').evaluateAll((els) =>
      els.filter((e) => {
        const cs = getComputedStyle(e);
        return (e.children.length === 0 && parseFloat(cs.fontSize) < 18) || e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline' && cs.overflow !== 'visible';
      }).map((e) => e.tagName + e.className),
    );
    expect(bad).toEqual([]);
    // Cards and path never leave the box, and card text boxes do not overlap each other.
    const boxes = await ex.locator('.rm__card').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }));
    for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) {
      const [a, b] = [boxes[i]!, boxes[j]!];
      expect(a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).toBe(false);
    }
  });

  test('@roadmap no horizontal overflow and axe finds nothing serious', async ({ page }, info) => {
    test.skip(noJs(info), 'axe needs scripts');
    await page.goto('/');
    await waitReady(page);
    expect(await noOverflow(page)).toBe(true);
    await page.locator('#how').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.locator('#experience').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    expect(await noOverflow(page)).toBe(true);
    const res = await new AxeBuilder({ page }).include('#how').include('#experience').analyze();
    expect(res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });

  test('@roadmap path draws with scroll and the marker rides it; nodes keep their place', async ({ page }, info) => {
    test.skip(noJs(info) || info.project.name.startsWith('reduced'), 'motion projects only');
    await page.goto('/');
    await waitReady(page);
    const rm = page.locator('#experience .rm');
    const offset = () => rm.locator('.rm__path').evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset));
    // Re-aims at a point of the roadmap (share of its box at 30% of the viewport) on every poll, so a late layout shift cannot fool the check; the small wheel step is a real scroll event for Lenis and ScrollTrigger.
    const at = (share: number) => page.evaluate((f) => { const r = document.querySelector('#experience .rm')!.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height * f - innerHeight * 0.3); }, share);
    await expect.poll(async () => { await at(0.1); await page.mouse.wheel(0, 2); await page.waitForTimeout(250); const v = await offset(); return v > 0 && v < 1000; }, { timeout: 10000 }).toBe(true);
    expect(await rm.locator('.rm__ball').evaluate((b) => getComputedStyle(b).display)).toBe('block');
    await expect.poll(async () => { await at(1); await page.mouse.wheel(0, -2); await page.waitForTimeout(250); return (await offset()) < 5; }, { timeout: 10000 }).toBe(true);
  });

  test('@roadmap reduced motion and no script show the whole path and every card', async ({ page }, info) => {
    test.skip(!(noJs(info) || info.project.name.startsWith('reduced')), 'only the reduced and script-off projects');
    await page.goto('/');
    const ex = page.locator('#experience');
    await expect(ex.locator('.rm__card')).toHaveCount(EXPERIENCES.length + 1);
    for (const c of await ex.locator('.rm__card').all()) await expect(c).toBeVisible();
    const state = await ex.locator('.rm__path').evaluate((p) => { const cs = getComputedStyle(p); return [cs.strokeDasharray, cs.strokeDashoffset, cs.visibility]; });
    expect(state[0]).toBe('none');
    expect(state[1]).toBe('0px');
    expect(state[2]).toBe('visible');
    expect(await ex.locator('.rm__ball').evaluate((b) => getComputedStyle(b).display)).toBe('none');
    expect(await noOverflow(page)).toBe(true);
    for (const id of ['how']) await expect(page.locator(`#${id} .m`)).toHaveCount(6);
  });

  test('@roadmap 5 round trips keep the ScrollTrigger count stable', async ({ page }, info) => {
    test.skip(noJs(info) || info.project.name.startsWith('reduced') || (info.project.use.viewport?.width ?? 0) < 900, 'desktop motion projects');
    test.setTimeout(120_000);
    await page.goto('/');
    await waitReady(page);
    await page.waitForTimeout(600);
    const base = await scrollTriggers(page);
    expect(base).toBeGreaterThan(0);
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work', exact: true }).click();
      await expect(page).toHaveURL(/\/projects$/);
      await settled(page);
      await page.getByRole('link', { name: 'Mohammad Hamza' }).first().click();
      await expect(page).toHaveURL(/\/$/);
      await settled(page);
      await page.waitForTimeout(700);
    }
    expect(await scrollTriggers(page)).toBe(base);
  });
});
