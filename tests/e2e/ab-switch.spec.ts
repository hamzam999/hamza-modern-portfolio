import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { LOCALES, localePath, type Locale } from '../../src/i18n/locales';
import { waitReady } from './helpers';

/**
 * "Switch to the classic version" link. Off by default; the build flag VITE_AB_SWITCH=1 turns it on (run these specs with
 * `VITE_AB_SWITCH=1 npx playwright test ab-switch`, the e2e build picks the flag up). Without the flag only the "no markup" test runs.
 */
const ON = process.env.VITE_AB_SWITCH === '1';
const LABEL: Record<Locale, string> = {
  en: 'Switch to the classic version',
  ar: 'التبديل إلى النسخة الكلاسيكية',
  de: 'Zur klassischen Version wechseln',
  es: 'Cambiar a la versión clásica',
  fr: 'Passer à la version classique',
};
const layer = (page: Page) => page.evaluate(() => (window.dataLayer ?? []).filter((e): e is Record<string, unknown> => typeof e === 'object' && e !== null && 'event' in e));

test.describe('ab switch off (default build)', () => {
  test.skip(ON, 'flag on');
  test('no switch markup in the page or in the server HTML', async ({ page, request }) => {
    await page.goto('/');
    await waitReady(page);
    await expect(page.locator('.ab-switch, [data-ab="ab_switch"], a[href*="variant=a"]')).toHaveCount(0);
    for (const l of LOCALES) {
      const html = await (await request.get(localePath(l, '/'))).text();
      expect(html).not.toMatch(/class="[^"]*ab-switch/);
      expect(html).not.toContain('data-ab="ab_switch"');
      expect(html).not.toContain('variant=a');
    }
  });
});

test.describe('ab switch on', () => {
  test.skip(!ON, 'needs a build with VITE_AB_SWITCH=1');

  for (const l of ['en', 'ar', 'de'] as const) {
    test(`${l}: footer link, name, href, 44 px target, plain link`, async ({ page }) => {
      await page.goto(localePath(l, '/projects'));
      await waitReady(page);
      const link = page.locator('.site-footer a.ab-switch');
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeVisible();
      await expect(link).toHaveAccessibleName(LABEL[l]);
      await expect(link).toHaveAttribute('href', `${localePath(l, '/projects')}?variant=a`);
      await expect(link).toHaveAttribute('data-no-transition', 'true');
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      // keyboard: reachable by Tab, visible focus ring
      await link.focus();
      const outline = await link.evaluate((e) => getComputedStyle(e).outlineStyle);
      expect(outline).not.toBe('none');
    });
  }

  test('click completes the href with the query and the hash', async ({ page }) => {
    await page.goto('/de/projects?utm_source=x&variant=b');
    await waitReady(page);
    const link = page.locator('.site-footer a.ab-switch');
    await link.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    await link.dispatchEvent('click');
    await expect(link).toHaveAttribute('href', '/de/projects?utm_source=x&variant=a');
    await page.goto('/ar?q=1#contact');
    await waitReady(page);
    const a = page.locator('.site-footer a.ab-switch');
    await a.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    await a.dispatchEvent('click');
    await expect(a).toHaveAttribute('href', '/ar?q=1&variant=a#contact');
  });

  test('server HTML already has the link (no layout shift), with the right href in every locale', async ({ request }) => {
    for (const l of LOCALES) {
      const html = await (await request.get(localePath(l, '/'))).text();
      expect(html).toContain(`href="${localePath(l, '/')}?variant=a"`);
      expect(html).toContain(LABEL[l]);
    }
  });

  test('the header pill shows from 1200 px only, and nothing overflows in any language', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'sets its own viewport');
    for (const w of [390, 768, 1000, 1024, 1100, 1199, 1200, 1280, 1440]) {
      for (const l of LOCALES) {
        await page.setViewportSize({ width: w, height: 800 });
        await page.goto(localePath(l, '/'));
        await waitReady(page);
        const r = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const pill = document.querySelector<HTMLElement>('.site-header .ab-switch');
          const els = [...document.querySelectorAll<HTMLElement>('.site-header__bar a, .site-header__bar button')].filter((e) => e.offsetParent);
          const rects = els.map((e) => e.getBoundingClientRect());
          const start = document.querySelector('.site-header__start')!.getBoundingClientRect();
          const end = document.querySelector('.site-header__end')!.getBoundingClientRect();
          const rtl = document.documentElement.dir === 'rtl';
          const nav = [...document.querySelectorAll<HTMLElement>('.site-header__nav .nav-link')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top));
          return {
            pill: Boolean(pill?.offsetParent),
            pillH: pill?.offsetParent ? pill.getBoundingClientRect().height : 0,
            over: document.documentElement.scrollWidth - vw,
            out: rects.filter((b) => b.left < -0.5 || b.right > vw + 0.5).length,
            gap: rtl ? start.left - end.right : end.left - start.right,
            navRows: new Set(nav).size,
            maxH: Math.max(...rects.map((b) => b.height)),
          };
        });
        const where = `${l} @ ${w}`;
        expect(r.pill, where).toBe(w >= 1200);
        expect(r.over, where).toBeLessThanOrEqual(0);
        expect(r.out, where).toBe(0);
        expect(r.gap, where).toBeGreaterThanOrEqual(8);
        expect(r.navRows, where).toBeLessThanOrEqual(1);
        expect(r.maxH, where).toBeLessThanOrEqual(48);
        // footer: no page overflow either
        const foot = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const a = document.querySelector<HTMLElement>('.site-footer a.ab-switch')!.getBoundingClientRect();
          return { out: a.left < -0.5 || a.right > vw + 0.5 };
        });
        expect(foot.out, where).toBe(false);
      }
    }
  });

  test('footer link does not overflow at the project width in every language', async ({ page }) => {
    for (const l of LOCALES) {
      await page.goto(localePath(l, '/'));
      await waitReady(page);
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const a = document.querySelector<HTMLElement>('.site-footer a.ab-switch')!.getBoundingClientRect();
        return { over: document.documentElement.scrollWidth - vw, out: a.left < -0.5 || a.right > vw + 0.5, h: a.height };
      });
      expect(r.over, l).toBeLessThanOrEqual(0);
      expect(r.out, l).toBe(false);
      expect(r.h, l).toBeGreaterThanOrEqual(44);
    }
  });

  for (const l of ['en', 'ar'] as const) {
    test(`@a11y ${l}: no serious or critical axe violations with the switch`, async ({ page }) => {
      await page.goto(localePath(l, '/'));
      await waitReady(page);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }

  async function click(page: Page, consent: 'granted' | 'denied' | null) {
    await page.addInitScript((c) => {
      try {
        if (c) localStorage.setItem('consent:v1', c);
        sessionStorage.clear();
      } catch { /* ignore */ }
      document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('a[data-ab="ab_switch"]')) e.preventDefault(); });
    }, consent);
    await page.goto('/de');
    await waitReady(page);
    if (consent === 'granted') await page.waitForFunction(() => (window.dataLayer ?? []).some((e) => (e as { event?: string }).event === 'ab_assignment'));
    await page.locator('.site-footer a.ab-switch').click();
    await page.waitForTimeout(400);
  }

  test('click with consent pushes ab_switch once with from and to', async ({ page }) => {
    await click(page, 'granted');
    expect((await layer(page)).filter((e) => e.event === 'ab_switch')).toEqual([{ event: 'ab_switch', ab_variant: 'b', page_locale: 'de', ab_from: 'b', ab_to: 'a' }]);
  });

  for (const consent of ['denied', null] as const) {
    test(`click with consent ${consent ?? 'unset'} pushes nothing`, async ({ page }) => {
      await click(page, consent);
      expect(await layer(page)).toEqual([]);
    });
  }

  test('navigating the link is a full page load to ?variant=a', async ({ page }) => {
    await page.route('**/*variant=a*', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>A</title>classic' }));
    await page.goto('/fr/projects');
    await waitReady(page);
    await page.evaluate(() => { (window as unknown as { __kept: boolean }).__kept = true; });
    await page.locator('.site-footer a.ab-switch').click();
    await expect(page).toHaveURL(/\/fr\/projects\?variant=a$/);
    await expect(page.locator('body')).toContainText('classic');
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBeUndefined();
  });
});
