import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const LOCALES = ['en', 'ar', 'de', 'es', 'fr'] as const;
const pre = (l: string) => (l === 'en' ? '' : `/${l}`);
const PAGES = ['/', '/projects', '/projects/navig', '/arcade', '/interview-framework'];
const DIR = { en: 'ltr', ar: 'rtl', de: 'ltr', es: 'ltr', fr: 'ltr' } as const;

test.describe('languages', () => {
  for (const l of LOCALES) {
    for (const p of PAGES) {
      test(`${l} ${p}: lang, dir, canonical, hreflang, one h1 @seo`, async ({ page }) => {
        await page.goto(pre(l) + (p === '/' && l !== 'en' ? '' : p));
        await expect(page.locator('html')).toHaveAttribute('lang', l);
        await expect(page.locator('html')).toHaveAttribute('dir', DIR[l]);
        const canon = await page.locator('link[rel="canonical"]').getAttribute('href');
        expect(canon).toContain(l === 'en' ? 'https://' : `/${l}`);
        await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(6);
        await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
        await expect(page.locator('h1')).toHaveCount(1);
      });
    }

    test(`${l}: no horizontal overflow on home, projects, a project and the arcade`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const p of ['/', '/projects', '/projects/navig', '/arcade']) {
        await page.goto(pre(l) + (p === '/' && l !== 'en' ? '' : p));
        await page.waitForLoadState('load');
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `${l} ${p}`).toBeLessThanOrEqual(1);
      }
    });

    test(`${l}: axe finds no serious issues on home`, async ({ page }) => {
      await page.goto(pre(l) || '/');
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    });

    test(`${l}: home reads in the language without JavaScript @nojs`, async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.goto(pre(l) || '/');
      await expect(page.locator('html')).toHaveAttribute('lang', l);
      const h1 = (await page.locator('h1').innerText()).trim();
      expect(h1.length).toBeGreaterThan(5);
      if (l !== 'en') expect(await page.locator('#level-origin, #level-skills').first().innerText()).not.toMatch(/Skills as listed on my resume/);
      await ctx.close();
    });
  }

  test('the switcher keeps the page and stores the choice', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/projects/navig');
    await page.locator('.lang-sw--header > summary').click();
    const de = page.locator('.lang-sw--header a[hreflang="de"]');
    await expect(de).toHaveAttribute('lang', 'de');
    await de.click();
    await expect(page).toHaveURL(/\/de\/projects\/navig$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    expect(await page.evaluate(() => localStorage.getItem('lang:v1'))).toBe('de');
  });

  test('the footer language list links to the same page and never redirects on its own', async ({ page }) => {
    await page.goto('/arcade');
    expect(new URL(page.url()).pathname).toBe('/arcade');
    await expect(page.locator('.footer .lang-sw--list a[hreflang="ar"]')).toHaveAttribute('href', '/ar/arcade');
  });
});
