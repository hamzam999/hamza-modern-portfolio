import { expect, test } from '@playwright/test';
import { SECTIONS } from '../../src/content/site';
import { waitReady } from './helpers';

test.describe('@home', () => {
  test('@home one h1, a focusable main, six sections in order', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('main#main[tabindex="-1"]')).toHaveCount(1);
    const ids = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(SECTIONS.map((s) => s.id));
  });

  test('@home flip cards are buttons and aria-expanded follows a tap', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'needs JavaScript');
    await page.goto('/');
    await waitReady(page);
    const cards = page.locator('#build button.bx');
    await expect(cards).toHaveCount(5);
    const first = cards.first();
    await first.scrollIntoViewIfNeeded();
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await first.click();
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await first.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  test('@home section dots exist on the home page only and are real anchors', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'needs JavaScript');
    await page.goto('/');
    const dots = page.getByRole('navigation', { name: 'Sections' });
    await expect(dots.locator('a[href^="#"]')).toHaveCount(SECTIONS.length);
    await page.goto('/projects');
    await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveCount(0);
  });

  test('@home placeholders (availability badge, reply time) are not rendered in production', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/Open for freelance|confirm availability|confirm reply time|I reply within/);
  });

  test('@home no horizontal overflow and no tiny primary targets', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'needs JavaScript');
    await page.goto('/');
    await waitReady(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main .btn, main .mail, main .bx, header a, header button')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44); })
        .map((e) => e.className || e.tagName),
    );
    expect(small).toEqual([]);
  });
});
