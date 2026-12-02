import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { waitReady } from './helpers';

const ROUTES = ['/', '/projects', '/projects/navig', '/projects/unified-trading-crm', '/no-such-page'] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

// Zero serious or critical violations; minor and moderate are reported but do not fail.
async function scan(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}

for (const route of ROUTES) {
  test(`@a11y ${route} has no serious or critical axe violations`, async ({ page }, info) => {
    // KNOWN APP BUG (reported in WP8b): the home trace links (a[data-index]) are under 24 px at desktop widths (axe target-size).
    test.fixme(route === '/' && (info.project.use.viewport?.width ?? 0) >= 1024, 'trace link target size below 24 px on desktop');
    await page.goto(route);
    if (!info.project.name.startsWith('nojs')) await waitReady(page);
    await page.waitForLoadState('networkidle');
    await scan(page);
  });
}

test('@a11y menu dialog open has no serious or critical axe violations', async ({ page }, info) => {
  test.skip((info.project.use.viewport?.width ?? 0) >= 768, 'Menu button is below 768 px only');
  await page.goto('/');
  await waitReady(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.waitForTimeout(500);
  await scan(page);
});

// Keyboard-only path: every focus stop has a visible indicator and is not hidden behind the fixed header.
test('@a11y keyboard path through the home page: visible focus, never behind the header', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('nojs') || info.project.use.hasTouch === true, 'keyboard path runs on desktop projects');
  test.setTimeout(120_000);
  await page.goto('/');
  await waitReady(page);
  await page.keyboard.press('Tab');
  const problems: string[] = [];
  let stops = 0;
  for (let i = 0; i < 160; i += 1) {
    await page.waitForTimeout(25);
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const inChrome = !!el.closest('header, .skip-link, .consent') || el.matches('.skip-link');
      const rect = el.getBoundingClientRect();
      const bar = document.querySelector('header')?.getBoundingClientRect();
      const covered = !inChrome && !!bar && rect.height > 0 && rect.top >= bar.top && rect.bottom <= bar.bottom && rect.left < bar.right && rect.right > bar.left;
      const indicator = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? 'outline' : cs.boxShadow !== 'none' ? 'shadow' : '';
      return { name: `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24)}`, indicator, covered, inert: !!el.closest('[inert]'), footer: !!el.closest('footer') };
    });
    if (r) {
      stops += 1;
      if (!r.indicator) problems.push(`no focus indicator: ${r.name}`);
      if (r.covered) problems.push(`covered by header: ${r.name}`);
      if (r.inert) problems.push(`focus on inert: ${r.name}`);
    }
    await page.keyboard.press('Tab');
  }
  expect(stops).toBeGreaterThan(30);
  expect(problems).toEqual([]);
});
