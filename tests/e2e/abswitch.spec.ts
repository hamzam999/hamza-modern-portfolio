import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * "Try the new version" link (A/B router). Rendered only when the build has VITE_AB_SWITCH=1.
 * Switch build: `VITE_AB_SWITCH=1 npm run build:e2e`, then `ABSWITCH=1 E2E_REUSE_BUILD=1 npx playwright test abswitch`.
 * Any other build must contain no switch markup (the second block runs there).
 */
const ON = process.env.ABSWITCH === '1';
const LOCALES = ['en', 'ar', 'de', 'es', 'fr'] as const;
const pre = (l: string) => (l === 'en' ? '' : `/${l}`);

test.describe('default build', () => {
  test.skip(ON, 'switch build');
  for (const l of LOCALES) {
    test(`${l}: no switch markup`, async ({ page }) => {
      await page.goto(pre(l) || '/');
      await expect(page.locator('.ab-switch')).toHaveCount(0);
      expect(await page.content()).not.toContain('variant=b');
    });
  }
});

test.describe('switch build', () => {
  test.skip(!ON, 'needs VITE_AB_SWITCH=1 build');
  const TEXT = { en: 'Try the new version', ar: 'جرّب النسخة الجديدة', de: 'Neue Version testen', es: 'Prueba la nueva versión', fr: 'Essayer la nouvelle version' };

  for (const l of LOCALES) {
    test(`${l}: link in the footer, no overflow at 390/1024/1440, axe clean`, async ({ page }) => {
      for (const w of [390, 1024, 1440]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.goto((pre(l) || '/') + '?x=1');
        const link = page.locator('.footer a.ab-switch');
        await expect(link).toHaveCount(1);
        await expect(link).toHaveText(TEXT[l]);
        await expect(link).toHaveAttribute('href', `${pre(l) || '/'}?x=1&variant=b`.replace('//', '/'));
        const box = (await link.boundingBox())!;
        expect(box.height, `${l} ${w}`).toBeGreaterThanOrEqual(44);
        await link.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${l} ${w}`).toBeLessThanOrEqual(1);
        const inside = await link.evaluate((el) => el.getBoundingClientRect().right <= window.innerWidth + 1 && el.getBoundingClientRect().left >= -1);
        expect(inside).toBe(true);
      }
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(bad.map((v) => v.id + ' ' + v.nodes.map((n) => n.target.join(' ')).join(',')), 'axe').toEqual([]);
    });
  }

  test('href keeps locale and path on inner pages; link is in the SSR html', async ({ page, request }) => {
    for (const [l, p] of [['en', '/projects'], ['ar', '/ar/arcade'], ['de', '/de/projects/navig']] as const) {
      await page.goto(p);
      await expect(page.locator('.footer a.ab-switch')).toHaveAttribute('href', `${p}?variant=b`);
      void l;
    }
    const html = await (await request.get('/de')).text();
    expect(html).toContain('class="ab-switch"');
    expect(html).toContain('href="/de?variant=b"');
  });

  test('keyboard focus is visible', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.footer a.ab-switch');
    await link.focus();
    await expect(link).toBeFocused();
    expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  });
});
