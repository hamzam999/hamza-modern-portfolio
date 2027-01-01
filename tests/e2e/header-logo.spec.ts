import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { LOCALES, localePath } from '../../src/i18n/locales';
import { waitReady } from './helpers';

const LABEL: Record<string, string> = { en: 'Mohammad Hamza, home', ar: 'محمد حمزة، الصفحة الرئيسية', de: 'Mohammad Hamza, Startseite', es: 'Mohammad Hamza, inicio', fr: 'Mohammad Hamza, accueil' };
const ARCADE: Record<string, string> = { en: 'Arcade', ar: 'الأركيد', de: 'Arcade', es: 'Arcade', fr: 'Arcade' };
const wide = (info: { project: { use: { viewport?: { width: number } | null } } }) => (info.project.use.viewport?.width ?? 0) >= 900;

test.describe('@header logo and nav', () => {
  for (const l of LOCALES) {
    test(`${l}: logo link is the favicon image, has its accessible name and goes home`, async ({ page }) => {
      await page.goto(localePath(l, '/projects'));
      await waitReady(page);
      const logo = page.locator('.site-header__bar .site-header__logo');
      await expect(logo).toHaveAccessibleName(LABEL[l]!);
      await expect(logo).toHaveAttribute('href', localePath(l, '/'));
      const img = logo.locator('img');
      await expect(img).toHaveAttribute('src', '/favicon.svg');
      expect(await img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
      const box = (await logo.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(40);
      expect(box.width).toBeLessThanOrEqual(48);
      await logo.click();
      await expect(page).toHaveURL(new RegExp(`${localePath(l, '/').replace(/\//g, '\\/')}$`));
    });

    test(`${l}: Arcade is in the desktop header with the localised path and aria-current, and the header does not overflow`, async ({ page }, info) => {
      test.skip(!wide(info), 'nav is in the bar from 900 px');
      await page.goto(localePath(l, '/'));
      await waitReady(page);
      const link = page.locator('.site-header__nav').getByRole('link', { name: ARCADE[l]!, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', localePath(l, '/arcade'));
      await expect(link).not.toHaveAttribute('aria-current', 'page');
      // nothing clipped: every header control inside the viewport, no wrapped nav, no page overflow
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bar = document.querySelector('.site-header__bar')!.getBoundingClientRect();
        const items = [...document.querySelectorAll<HTMLElement>('.site-header__bar a, .site-header__bar button')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
        const links = [...document.querySelectorAll<HTMLElement>('.site-header__nav .nav-link')].map((e) => e.getBoundingClientRect());
        return {
          over: document.documentElement.scrollWidth - vw,
          out: items.filter((b) => b.left < -0.5 || b.right > vw + 0.5).length,
          tops: new Set(links.map((b) => Math.round(b.top))).size,
          barH: bar.height,
          scrollW: document.querySelector('.site-header__bar')!.scrollWidth - document.querySelector('.site-header__bar')!.clientWidth,
        };
      });
      expect(r).toMatchObject({ out: 0, tops: 1, scrollW: 0 });
      expect(r.over).toBeLessThanOrEqual(0);
      await page.goto(localePath(l, '/arcade'));
      await waitReady(page);
      await expect(page.locator('.site-header__nav').getByRole('link', { name: ARCADE[l]!, exact: true })).toHaveAttribute('aria-current', 'page');
    });
  }

  for (const w of [900, 1024, 1440]) {
    test(`header fits at ${w} px in every language`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop-1440', 'sets its own viewport');
      for (const l of LOCALES) {
        await page.setViewportSize({ width: w, height: 800 });
        await page.goto(localePath(l, '/'));
        await waitReady(page);
        const r = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const els = [...document.querySelectorAll<HTMLElement>('.site-header__bar a, .site-header__bar button')].filter((e) => e.offsetParent);
          const rects = els.map((e) => e.getBoundingClientRect());
          const nav = document.querySelector('.site-header__nav')!.getBoundingClientRect();
          const logo = document.querySelector('.site-header__bar .site-header__logo')!.getBoundingClientRect();
          const end = document.querySelector('.site-header__end')!.getBoundingClientRect();
          const rtl = document.documentElement.dir === 'rtl';
          return { out: rects.filter((b) => b.left < -0.5 || b.right > vw + 0.5).length, h: Math.max(...rects.map((b) => b.height)), gap: rtl ? logo.left - end.right : end.left - logo.right, navW: nav.width, rtl, logoSide: rtl ? logo.right > vw / 2 : logo.left < vw / 2 };
        });
        expect(r.out, `${l} ${w}`).toBe(0);
        expect(r.h, `${l} ${w}`).toBeLessThanOrEqual(48);
        expect(r.gap, `${l} ${w}`).toBeGreaterThanOrEqual(0);
        expect(r.logoSide, `${l} ${w} logo on the start side`).toBe(true);
      }
    });
  }

  test('below 900 px the nav collapses into the Menu button, which lists Arcade', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'sets its own viewport');
    await page.setViewportSize({ width: 880, height: 800 });
    await page.goto('/');
    await waitReady(page);
    await expect(page.locator('.site-header__nav')).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Arcade', exact: true })).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Mohammad Hamza, home' })).toBeVisible();
  });
});

test.describe('@header prerendered icon tags', () => {
  const dist = path.resolve(import.meta.dirname, '../../dist');
  const pages = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      if (statSync(p).isDirectory()) return f === 'assets' || f === 'og' || f === 'classic' ? [] : pages(p);
      return f.endsWith('.html') ? [p] : [];
    });
  test('every prerendered page has the icon, apple-touch-icon, manifest and theme-color tags, pointing at existing files', () => {
    const files = pages(dist);
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const html = readFileSync(f, 'utf8');
      for (const re of [
        /<link rel="icon" href="\/favicon\.ico" sizes="48x48"/,
        /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml"/,
        /<link rel="icon" href="\/favicon-32x32\.png" type="image\/png" sizes="32x32"/,
        /<link rel="icon" href="\/favicon-16x16\.png" type="image\/png" sizes="16x16"/,
        /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"/,
        /<link rel="manifest" href="\/site\.webmanifest"/,
        /<meta name="theme-color" content="#f7f3ea"/,
      ]) expect(html, `${path.relative(dist, f)} ${re}`).toMatch(re);
    }
    for (const n of ['favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'site.webmanifest']) {
      expect(existsSync(path.join(dist, n)), n).toBe(true);
    }
  });
});
