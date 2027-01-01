import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { LOCALES, dirOf, localePath } from '../../src/i18n/locales';
import { waitReady } from './helpers';

const ROUTES = ['/', '/projects', '/projects/navig', '/arcade'] as const;
const SITE = 'https://erhamza.tech';
const abs = (l: string, p: string) => (l === 'en' && p === '/' ? `${SITE}/` : SITE + localePath(l as never, p));
const overflow = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('@i18n prerendered HTML', () => {
  for (const l of LOCALES) {
    for (const r of [...ROUTES, '/404']) {
      test(`@seo ${l} ${r}: lang, dir, one h1, hreflang, canonical`, async ({ request }) => {
        const url = r === '/404' ? (l === 'en' ? '/404.html' : `/${l}/404.html`) : localePath(l, r);
        const html = await (await request.get(url)).text();
        expect(html).toContain(`<html lang="${l}" dir="${dirOf(l)}">`);
        expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
        if (r === '/404') return;
        for (const x of [...LOCALES, 'x-default']) {
          const href = abs(x === 'x-default' ? 'en' : x, r);
          expect(html).toContain(`<link rel="alternate" hreflang="${x}" href="${href}">`);
        }
        expect(html).toContain(`<link rel="canonical" href="${abs(l, r)}">`);
        expect(html).toContain(`"inLanguage":"${l}"`);
      });
    }
  }
  test('@seo titles are unique across the site', async ({ request }) => {
    const titles = new Set<string>();
    let n = 0;
    for (const l of LOCALES) for (const r of ROUTES) {
      const html = await (await request.get(localePath(l, r))).text();
      titles.add(/<title>([^<]*)<\/title>/.exec(html)![1]!);
      n++;
    }
    expect(titles.size).toBe(n);
  });
  test('@seo sitemap lists alternates and llms.txt exists per language', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    expect(xml).toContain('hreflang="x-default"');
    expect(xml).toContain(`<loc>${SITE}/de/projects/navig</loc>`);
    for (const l of LOCALES) expect((await request.get(l === 'en' ? '/llms.txt' : `/${l}/llms.txt`)).status()).toBe(200);
  });
});

test.describe('@i18n pages', () => {
  for (const l of LOCALES) {
    test(`${l}: no horizontal overflow on home, a project and the arcade; axe has no serious issue on home`, async ({ page }) => {
      for (const r of ['/', '/projects/navig', '/arcade']) {
        await page.goto(localePath(l, r));
        await waitReady(page);
        expect(await overflow(page), `${l} ${r}`).toBeLessThanOrEqual(0);
      }
      await page.goto(localePath(l, '/'));
      await waitReady(page);
      const res = await new AxeBuilder({ page }).analyze();
      expect(res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 90)}`)).toEqual([]);
    });
  }

  test('de and fr: no clipped labels on pills, buttons and badges', async ({ page }) => {
    for (const l of ['de', 'fr']) {
      for (const r of ['/', '/projects']) {
        await page.goto(localePath(l as never, r));
        await waitReady(page);
        const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.btn, .pill, .hire, .tg li, .chips li, .cat__n, .badge, .filter-btn, .sk2__tab, .nav-link, .case-cta')]
          .filter((el) => el.getClientRects().length > 0 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className + ': ' + el.textContent?.slice(0, 30)));
        expect(bad, `${l} ${r}`).toEqual([]);
      }
    }
  });

  test('ar: RTL layout, name inside the viewport, dots rail on the left, header mirrored', async ({ page }, info) => {
    await page.goto('/ar');
    await waitReady(page);
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir])).toEqual(['ar', 'rtl']);
    const name = await page.locator('.s1__name').boundingBox();
    const vw = page.viewportSize()!.width;
    expect(name!.x).toBeGreaterThanOrEqual(0);
    expect(name!.x + name!.width).toBeLessThanOrEqual(vw + 1);
    const lines = await page.locator('.s1__name .ln').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    expect(Math.min(...lines) / Math.max(...lines)).toBeGreaterThan(0.6);
    expect(await page.locator('.s1__name .ch').count()).toBe(2); // whole words, never single letters
    const logo = await page.locator('.site-header__bar .site-header__logo').boundingBox();
    expect(logo!.x).toBeGreaterThan(vw / 2); // the logo moved to the right edge
    if (!info.project.name.startsWith('mobile')) {
      const dots = await page.locator('.dots').boundingBox();
      expect(dots!.x).toBeLessThan(vw / 2);
    }
  });

  test('switcher keeps the page, stores the choice and never redirects on its own', async ({ page, context }, info) => {
    await page.goto('/projects/navig');
    await waitReady(page);
    expect(new URL(page.url()).pathname).toBe('/projects/navig');
    if (info.project.name.startsWith('mobile')) {
      await page.getByRole('button', { name: 'Menu' }).click();
      await page.locator('.lang-sw--menu a[lang="de"]').click();
    } else {
      const btn = page.locator('.lang-sw__btn');
      await btn.focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('.lang-sw__list')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('.lang-sw__list')).toBeHidden();
      await btn.click();
      await expect(page.locator('.lang-sw__list .lang-sw__opt[aria-current="true"]')).toHaveAttribute('lang', 'en');
      await page.locator('.lang-sw__list .lang-sw__opt[lang="de"]').click();
    }
    await expect.poll(() => new URL(page.url()).pathname).toBe('/de/projects/navig');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('h1')).toHaveText('NAVIG');
    expect((await context.cookies()).find((c) => c.name === 'site_lang')?.value).toBe('de');
    expect(await page.evaluate(() => localStorage.getItem('lang:v1'))).toBe('de');
    await page.goto('/projects'); // a stored choice does not redirect
    expect(new URL(page.url()).pathname).toBe('/projects');
  });
});

test.describe('@nojs i18n', () => {
  for (const l of LOCALES) {
    test(`@nojs ${l}: the home page is complete without script`, async ({ page }) => {
      await page.goto(localePath(l, '/'));
      await expect(page.locator('h1')).toHaveCount(1);
      for (const id of ['about', 'build', 'work', 'skills', 'how', 'experience', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator(`footer a[lang="${l}"][aria-current="true"]`)).toHaveCount(1);
      await expect(page.locator('#how li.m')).toHaveCount(6);
    });
  }
});
