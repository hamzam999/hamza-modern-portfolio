import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

// Reduced-motion extras and forced colors. Only the reduced-* projects run the first block.
test.describe('@reduced', () => {
  test('@reduced no motion class, no loader, no GL canvas, content visible', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('reduced'), 'reduced-motion projects only');
    await page.goto('/');
    await waitReady(page);
    expect(await page.evaluate(() => document.documentElement.classList.contains('motion'))).toBe(false);
    await expect(page.locator('.gl-canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('main h1, main h2, main p')].filter((e) => {
        const cs = getComputedStyle(e);
        return cs.visibility === 'hidden' || Number(cs.opacity) === 0;
      }).length,
    );
    expect(hidden).toBe(0);
  });

  test('@reduced nothing animates after load', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('reduced'), 'reduced-motion projects only');
    await page.goto('/');
    await waitReady(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${(a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? 'anim'} on ${(a.effect as KeyframeEffect | null)?.target?.nodeName}.${String((a.effect as KeyframeEffect | null)?.target?.getAttribute('class') ?? '')}`),
    );
    expect(running).toEqual([]);
  });

  test('@reduced navigation under reduced motion settles with the curtain hidden', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('reduced') || (info.project.use.viewport?.width ?? 0) < 768, 'desktop reduced only');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('curtain')!).visibility), { timeout: 5000 }).toBe('hidden');
    await expect(page.locator('#main')).toBeFocused();
  });
});

test('@forced forced-colors keeps controls visible', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'one project');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' });
  await expect(link).toBeVisible();
  await link.focus();
  const outline = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement as Element);
    return { style: cs.outlineStyle, width: cs.outlineWidth };
  });
  expect(outline.style).not.toBe('none');
});
