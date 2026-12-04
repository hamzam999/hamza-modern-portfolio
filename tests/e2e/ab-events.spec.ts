import { expect, test, type Page } from '@playwright/test';
import { waitReady } from './helpers';

/** A/B events for variant B: dataLayer pushes only after consent (docs/AB_TESTING.md). The e2e build exposes the same gate as production. */
const layer = (page: Page) => page.evaluate(() => (window.dataLayer ?? []).filter((e): e is Record<string, unknown> => typeof e === 'object' && e !== null && 'event' in e));

async function open(page: Page, consent: 'granted' | 'denied' | null, url = '/') {
  await page.addInitScript((c) => {
    try {
      if (c) localStorage.setItem('consent:v1', c);
      sessionStorage.clear();
    } catch { /* ignore */ }
    // Never leave the page when a mailto: or external link is clicked.
    document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('a[href^="mailto:"], a[target="_blank"]')) e.preventDefault(); });
  }, consent);
  await page.goto(url);
  await waitReady(page);
}

test.describe('ab events', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, 'desktop only');

  test('consent granted: ab_assignment once, then click events', async ({ page }) => {
    await open(page, 'granted');
    await page.waitForFunction(() => (window.dataLayer ?? []).some((e) => (e as { event?: string }).event === 'ab_assignment'));
    let events = await layer(page);
    expect(events.filter((e) => e.event === 'ab_assignment')).toEqual([{ event: 'ab_assignment', ab_variant: 'b', page_locale: 'en', ab_source: 'direct' }]);

    await page.locator('.cta a.btn').first().click();
    await page.locator('#contact a.mail').dispatchEvent('click');
    await page.locator('#contact a[href*="linkedin.com"]').first().dispatchEvent('click');
    events = await layer(page);
    const names = events.map((e) => e.event);
    expect(names).toContain('cta_start_project');
    expect(names).toContain('email_click');
    expect(names).toContain('linkedin_click');
    for (const e of events) {
      expect(e.ab_variant).toBe('b');
      expect(e.page_locale).toBe('en');
    }
    expect(JSON.stringify(events)).not.toMatch(/@|mailto|linkedin\.com/);
    expect(names.filter((n) => n === 'ab_assignment')).toHaveLength(1);
  });

  test('a project link sends project_open with the slug', async ({ page }) => {
    await open(page, 'granted');
    await page.waitForFunction(() => (window.dataLayer ?? []).some((e) => (e as { event?: string }).event === 'ab_assignment'));
    await page.locator('a[href="/projects/navig"]').first().dispatchEvent('click', { bubbles: true, cancelable: true });
    const e = (await layer(page)).find((x) => x.event === 'project_open');
    expect(e).toMatchObject({ ab_variant: 'b', page_locale: 'en', project_slug: 'navig' });
  });

  test('?variant=b is reported as override and the locale follows the URL', async ({ page }) => {
    await open(page, 'granted', '/de?variant=b');
    await page.waitForFunction(() => (window.dataLayer ?? []).some((e) => (e as { event?: string }).event === 'ab_assignment'));
    expect((await layer(page)).find((x) => x.event === 'ab_assignment')).toMatchObject({ page_locale: 'de', ab_source: 'override' });
  });

  for (const consent of ['denied', null] as const) {
    test(`consent ${consent ?? 'unset'}: nothing reaches the dataLayer`, async ({ page }) => {
      await open(page, consent);
      await page.waitForTimeout(800);
      await page.locator('.cta a.btn').first().click();
      await page.locator('#contact a.mail').dispatchEvent('click');
      await page.mouse.wheel(0, 6000);
      await page.waitForTimeout(500);
      expect(await layer(page)).toEqual([]);
      expect(await page.evaluate(() => window.dataLayer?.length ?? 0)).toBe(0);
    });
  }
});
