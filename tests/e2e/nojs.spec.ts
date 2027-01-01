import { expect, test } from '@playwright/test';
import { PROJECTS } from '../../src/content/projects';

// Runs in the nojs-1440 project (JavaScript disabled): the prerendered HTML is the whole page.
test.describe('@nojs', () => {
  test.beforeEach(({}, info) => {
    test.skip(!info.project.name.startsWith('nojs'), 'JavaScript-disabled project only');
  });

  test('@nojs home: every section is visible, curtain is hidden', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mohammad');
    expect(await page.evaluate(() => document.documentElement.classList.contains('js'))).toBe(false);
    for (const sel of ['#curtain']) {
      const box = await page.locator(sel).boundingBox();
      const vis = await page.locator(sel).isVisible();
      expect(vis && box && box.width > 0 && box.height > 0, `${sel} must not cover the page`).toBeFalsy();
    }
    expect((await page.locator('main').innerText()).length).toBeGreaterThan(800);
    // Nothing in main is left at opacity 0 or visibility hidden by an unplayed reveal.
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a')].filter((e) => {
        const cs = getComputedStyle(e);
        return (cs.visibility === 'hidden' || Number(cs.opacity) === 0) && (e as HTMLElement).innerText?.trim();
      }).map((e) => `${e.tagName}:${(e as HTMLElement).innerText.slice(0, 30)}`),
    );
    expect(hidden).toEqual([]);
    for (const id of ['hero', 'about', 'build', 'work', 'skills', 'how', 'experience', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();
  });

  test('@nojs home links the featured work, the index and the contact path', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('a[href^="/projects"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    for (const slug of ['navig', 'codeslytic-budget', 'lammles', 'gesim']) expect(hrefs, slug).toContain(`/projects/${slug}`);
    expect(hrefs).toContain('/projects');
    // The five flip cards keep their detail text in the page when there is no script to flip them.
    await expect(page.locator('#build')).toContainText('25,000+ GPU particles');
    await expect(page.locator('#build .alt').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Start a project/i }).first()).toBeVisible();
    expect(await page.content()).not.toMatch(/\+91|9919/);
  });

  test('@nojs work index and case pages render their text', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible();
    expect(await page.locator('main a[href^="/projects/"]').count()).toBeGreaterThanOrEqual(PROJECTS.length);
    await page.goto('/projects/navig');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('NAVIG');
    await expect(page.locator('main')).toContainText('particles');
  });

  test('@nojs links have names, images have alt, landmarks are present', async ({ page }) => {
    for (const route of ['/', '/projects', '/projects/navig']) {
      await page.goto(route);
      const links = await page.locator('a[href]').evaluateAll((els) =>
        els.map((e) => ({ href: e.getAttribute('href'), name: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim() })),
      );
      for (const l of links) expect(l.name.length, `${route}: link ${l.href} has no name`).toBeGreaterThan(0);
      expect(await page.locator('img:not([alt])').count(), `${route}: img without alt`).toBe(0);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('footer')).toHaveCount(1);
    }
  });
});
