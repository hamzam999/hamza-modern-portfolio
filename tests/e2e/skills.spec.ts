import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SKILL_BRANCHES } from '../../src/content/skills';
import { PROJECTS } from '../../src/content/projects';
import { scrollTriggers, settleSubtree, waitReady } from './helpers';

const sectionBox = (page: Page) => page.locator('#skills').evaluate((e) => ({ h: e.getBoundingClientRect().height, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));

test.describe('@skills', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'script-off case runs in its own test below');
  });

  test('@skills default category, click, keyboard, skill tap updates Used in', async ({ page }) => {
    await page.goto('/');
    await waitReady(page);
    const skills = page.locator('#skills');
    const tabs = skills.getByRole('tab');
    await expect(tabs).toHaveCount(10);
    await expect(skills.getByRole('tab', { name: /^Frontend/ })).toHaveAttribute('aria-selected', 'true');
    await expect(skills.getByRole('tabpanel')).toHaveCount(1);
    await expect(skills.getByRole('tab', { name: /^Frontend/ })).toHaveAttribute('aria-controls', 'sk-panel-frontend');
    expect(await tabs.evaluateAll((els) => els.map((e) => e.getAttribute('tabindex')))).toEqual(['0', ...Array(9).fill('-1')]);
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
    await page.locator('#skills').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const triggers = await scrollTriggers(page);

    await skills.getByRole('tab', { name: /^Shopify/ }).click();
    await expect(skills.getByRole('tabpanel')).toContainText('Liquid');
    await expect(skills.getByRole('tabpanel').getByRole('link', { name: 'Lammle’s' })).toHaveAttribute('href', '/projects/lammles');
    await expect(skills.getByRole('tabpanel')).not.toContainText('React Router');

    // keyboard: Arrow, Home, End roving
    await skills.getByRole('tab', { name: /^Shopify/ }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(skills.getByRole('tab', { name: /^Web3/ })).toBeFocused();
    await expect(skills.getByRole('tab', { name: /^Web3/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(skills.getByRole('tab', { name: /^Currently learning/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(skills.getByRole('tab', { name: /^Frontend/ })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Home');
    await expect(skills.getByRole('tab', { name: /^Frontend/ })).toHaveAttribute('aria-selected', 'true');

    // tapping a skill selects it, tapping again clears
    const used = skills.locator('.sk2__panel.is-active .sk2__used');
    const before = await used.innerText();
    const pill = skills.locator('.sk2__panel.is-active .sk2__pill', { hasText: /^Three\.js$|^Redux$/ }).first();
    await skills.locator('.sk2__panel.is-active .sk2__pill', { hasText: /^React$/ }).click();
    await expect(used.locator('h4')).toContainText('React');
    await expect(used.locator('a[href^="/projects/"]').first()).toBeVisible();
    expect(await used.innerText()).not.toBe(before);
    await skills.locator('.sk2__panel.is-active .sk2__pill', { hasText: /^React$/ }).click();
    await expect(used.locator('h4')).not.toContainText('React');
    void pill;
    await expect.poll(() => scrollTriggers(page)).toBe(triggers);
  });

  test('@skills all Used in links resolve to real projects', async ({ page }) => {
    await page.goto('/');
    const slugs = new Set<string>(PROJECTS.map((p) => p.slug));
    const hrefs = await page.locator('#skills a[href^="/projects/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')!.replace('/projects/', '')));
    expect(hrefs.length).toBeGreaterThan(10);
    for (const h of hrefs) expect(slugs.has(h), h).toBe(true);
    expect(await page.locator('#skills .sk2__plain a, #skills a[href="#experience"]').count()).toBe(0);
  });

  test('@skills section height, no horizontal overflow, text and targets', async ({ page }, info) => {
    await page.goto('/');
    await waitReady(page);
    const vp = page.viewportSize()!;
    const b = await sectionBox(page);
    const limit = vp.width >= 1400 ? 1.2 * vp.height : vp.width >= 1000 ? 1.6 * vp.height : vp.width >= 600 ? 2.4 * vp.height : 2 * 844;
    expect(b.h, `${info.project.name} section height ${b.h} vs ${limit}`).toBeLessThanOrEqual(limit);
    expect(b.sw).toBeLessThanOrEqual(b.cw);
    // every visible text node at least 18px; touch targets at least 44px high
    const small = await page.locator('#skills').evaluate((root) => {
      const bad: string[] = [];
      for (const el of root.querySelectorAll<HTMLElement>('h3, h4, p, li, button, a, span, small')) {
        if (el.classList.contains('kick') || !el.childNodes.length || el.offsetParent === null || el.closest('.sr-only')) continue;
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        if (own && parseFloat(getComputedStyle(el).fontSize) < 17.99) bad.push(`${el.tagName}.${el.className}:${el.textContent!.slice(0, 20)}`);
      }
      return bad;
    });
    expect(small).toEqual([]);
    const short = await page.locator('#skills button:visible, #skills .sk2__used a:visible').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    expect(short).toEqual([]);
  });

  test('@skills tabs are not clipped on phones and no axe serious', async ({ page }, info) => {
    await page.goto('/');
    await waitReady(page);
    await page.locator('#skills').scrollIntoViewIfNeeded();
    if (info.project.use.isMobile) {
      const clipped = await page.locator('.sk2__tab').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
      expect(clipped).toBe(0);
      expect(await page.locator('.sk2__tabs').evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    }
    await settleSubtree(page, '#skills'); // the pills fade and the badge counts up on entry; axe must not sample mid-animation
    const r = await new AxeBuilder({ page }).include('#skills').analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('@skills no-JS', () => {
  test('@nojs skills: all 77 skills and every group are in the HTML', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('nojs'), 'JavaScript-disabled project only');
    await page.goto('/');
    const skills = page.locator('#skills');
    await expect(skills.locator('.sk2__pill')).toHaveCount(77);
    await expect(skills.locator('.sk2__panel')).toHaveCount(10);
    for (const b of SKILL_BRANCHES) await expect(skills.locator(`#sk-panel-${b.id}`)).toBeVisible();
    for (const n of SKILL_BRANCHES.flatMap((b) => b.nodes)) expect(await skills.innerText(), n.name).toContain(n.name);
    await expect(skills.locator('.sk2__tabs')).toBeHidden();
  });
});
