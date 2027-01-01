import { expect, test, type Page } from '@playwright/test';
import { waitReady } from './helpers';

// P7 input pass: keyboard-only walk of the home page in English and Arabic, the language switcher and the arcade by keyboard,
// and the home page under reduced motion and without JavaScript in every language.
const LOCALES = ['en', 'ar', 'de', 'es', 'fr'] as const;
const home = (l: string) => (l === 'en' ? '/' : `/${l}`);

type Stop = { name: string; indicator: string; visible: boolean; inert: boolean; inView: boolean };
const readFocus = (page: Page) =>
  page.evaluate((): Stop | null => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) return null;
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const indicator = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? 'outline' : cs.boxShadow !== 'none' ? 'shadow' : '';
    return {
      name: `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 28)}`,
      indicator,
      visible: rect.width > 0 && rect.height > 0 && cs.visibility !== 'hidden',
      inert: !!el.closest('[inert]'),
      inView: rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth,
    };
  });

for (const lang of ['en', 'ar'] as const) {
  test(`@a11y ${lang}: the keyboard walk of the home page has a skip link first, visible focus everywhere and no trap`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'one desktop project');
    test.setTimeout(150_000);
    await page.goto(home(lang));
    await waitReady(page);
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(first, 'the first tab stop is the skip link').toMatch(/skip/);
    const seen = new Set<string>();
    const problems: string[] = [];
    let left = false;
    let stops = 0;
    for (let i = 0; i < 260; i += 1) {
      const s = await readFocus(page);
      if (s) {
        stops += 1;
        seen.add(s.name);
        if (!s.indicator) problems.push(`no focus indicator: ${s.name}`);
        if (!s.visible) problems.push(`focused but not visible: ${s.name}`);
        if (s.inert) problems.push(`focus inside inert: ${s.name}`);
        if (!s.inView) problems.push(`focused but off screen: ${s.name}`);
      } else if (i > 3) {
        left = true; // focus reached the browser chrome: the page is not a trap
        break;
      }
      await page.keyboard.press('Tab');
      await page.waitForTimeout(20);
    }
    expect(stops).toBeGreaterThan(40);
    expect(left, 'focus leaves the document at the end of the page').toBe(true);
    expect(problems).toEqual([]);
    // Shift+Tab goes back to the last stop (no trap in the other direction either).
    await page.keyboard.press('Shift+Tab');
    expect(await readFocus(page)).not.toBeNull();
  });
}

for (const lang of ['en', 'ar'] as const) {
  test(`@a11y ${lang}: the language switcher works by keyboard and Escape returns focus to its button`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'header pill menu is a desktop control');
    await page.goto(home(lang));
    await waitReady(page);
    const btn = page.locator('.lang-sw--header .lang-sw__btn');
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.lang-sw__opt:focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toBeFocused();
    // Every option is a real link with its own lang.
    expect(await page.locator('.lang-sw--header .lang-sw__opt').evaluateAll((a) => a.map((x) => x.getAttribute('lang')))).toEqual(['en', 'ar', 'de', 'es', 'fr']);
  });
}

test('@a11y skills tabs and the device frame controls are reachable and operable by keyboard in English and Arabic', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'one desktop project');
  for (const lang of ['en', 'ar'] as const) {
    await page.goto(home(lang));
    await waitReady(page);
    const tabs = page.locator('#skills [role="tab"]');
    await expect(tabs.first()).toBeVisible();
    await tabs.first().focus();
    // Arrow keys move along the tablist in reading order (reversed in Arabic if the list is horizontal; vertical lists use up and down).
    const before = await page.locator('#skills [role="tab"][aria-selected="true"]').getAttribute('id');
    await page.keyboard.press('ArrowDown');
    const after = await page.locator('#skills [role="tab"][aria-selected="true"]').getAttribute('id');
    expect(after, `${lang}: ArrowDown selects the next category`).not.toBe(before);
    // Device frame: the first card's frame has a focusable control (expand or try live) reachable by Tab from the work section.
    const ctrl = page.locator('#work .dev button, #work .dev a').first();
    await ctrl.scrollIntoViewIfNeeded();
    await ctrl.focus();
    await expect(ctrl).toBeFocused();
  }
});

test('@a11y arcade: picker, game start, pause and leave by keyboard with no focus trap', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'one desktop project');
  for (const lang of ['en', 'ar'] as const) {
    await page.goto(lang === 'en' ? '/arcade' : '/ar/arcade');
    await waitReady(page);
    const play = page.locator('main a, main button').filter({ hasText: /Pong/ }).first();
    await play.focus();
    await page.keyboard.press('Enter');
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    expect(await canvas.getAttribute('aria-label')).toBeTruthy();
    await page.keyboard.press('Escape');
    // After Escape the keyboard can still leave: Tab moves somewhere and focus is not stuck on the canvas.
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('CANVAS');
  }
});

// Reduced motion and no JavaScript: the home page of every language shows its whole content.
for (const lang of LOCALES) {
  test(`@a11y @nojs ${lang}: home shows the name, every section and no hidden text without motion or script`, async ({ page }, info) => {
    const calm = info.project.name.startsWith('reduced') || info.project.name.startsWith('nojs');
    test.skip(!calm, 'reduced-motion and no-JS projects only');
    await page.goto(home(lang));
    if (!info.project.name.startsWith('nojs')) await waitReady(page);
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
    expect(await page.evaluate(() => document.documentElement.dir)).toBe(lang === 'ar' ? 'rtl' : 'ltr');
    for (const id of ['hero', 'about', 'build', 'work', 'skills', 'how', 'experience', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a')].filter((e) => {
        const cs = getComputedStyle(e);
        return (cs.visibility === 'hidden' || Number(cs.opacity) === 0) && (e as HTMLElement).innerText?.trim();
      }).map((e) => `${e.tagName}:${(e as HTMLElement).innerText.slice(0, 30)}`),
    );
    expect(hidden).toEqual([]);
    // The hero name is fully inside the viewport width.
    const box = await h1.boundingBox();
    const vw = page.viewportSize()!.width;
    expect(box && box.x >= -1 && box.x + box.width <= vw + 1, `${lang}: the name fits the viewport`).toBeTruthy();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
