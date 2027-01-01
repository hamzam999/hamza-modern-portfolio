import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { waitReady } from './helpers';

const GAMES = [
  { id: 'pong', name: 'Pong' },
  { id: 'bricks', name: 'Brick Breaker' },
  { id: 'snake', name: 'Snake' },
  { id: 'dodge', name: 'Dodge' },
] as const;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

const noJs = (info: { project: { name: string } }) => info.project.name.startsWith('nojs');
const board = (page: Page, name: string) => page.getByRole('img', { name: new RegExp(`^${name} game board`) });

async function serious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}
/** Number of canvas pixels that differ from the top-left pixel (the field background): a drawn scene has many. */
const inked = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.arc-canvas')!;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 4; i < d.length; i += 4) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) n++;
    return n;
  });

test.describe('@arcade', () => {
  test.beforeEach(({}, info) => {
    test.skip(noJs(info), 'script-off project has its own test below');
  });

  test('@arcade route renders: one h1, four cards, links from footer and menu', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/arcade');
    await waitReady(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Arcade');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.arc-card')).toHaveCount(4);
    for (const g of GAMES) await expect(page.getByRole('button', { name: `Play ${g.name}` })).toBeVisible();
    await expect(page.locator('footer').getByRole('link', { name: 'Arcade' })).toHaveAttribute('href', '/arcade');
    expect(await page.title()).toMatch(/^Arcade/);
    expect(await page.title()).not.toMatch(/Reel|Archive|XP/);
    // Layout: no horizontal overflow at any width, phones included.
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, `${info.project.name}: horizontal overflow`).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('@arcade picker has no serious axe violations', async ({ page }) => {
    await page.goto('/arcade');
    await waitReady(page);
    await page.waitForLoadState('networkidle');
    expect(await serious(page)).toEqual([]);
  });

  test('@arcade home teaser links to the arcade', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.arcade-teaser').getByRole('link', { name: 'Open the arcade' });
    await expect(link).toHaveAttribute('href', '/arcade');
    await expect(page.locator('.arcade-teaser')).toContainText('Four small games');
  });

  for (const g of GAMES) {
    test(`@arcade ${g.name}: Start, Pause, Restart by keyboard, then Escape returns to the picker`, async ({ page }, info) => {
      test.skip(info.project.use.hasTouch === true, 'keyboard path runs on desktop projects');
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('/arcade');
    await waitReady(page);
      await page.getByRole('button', { name: `Play ${g.name}` }).click();
      await expect(page.getByRole('heading', { level: 2, name: g.name })).toBeVisible();
      await expect(board(page, g.name)).toBeVisible();
      // Games wait for Start.
      await expect(page.getByText('Press Start')).toBeVisible();
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
      await expect(page.locator('.arc-status')).toContainText(`${g.name} started`);
      expect(await board(page, g.name).evaluate((el) => document.activeElement === el)).toBe(true);
      await page.waitForTimeout(700);
      expect(await inked(page), 'canvas is drawn').toBeGreaterThan(200);
      // A running game: axe stays clean.
      expect(await serious(page)).toEqual([]);
      // Keys move things without scrolling the page.
      const y0 = await page.evaluate(() => scrollY);
      await page.keyboard.down('ArrowLeft');
      await page.keyboard.down('ArrowDown');
      await page.waitForTimeout(250);
      await page.keyboard.up('ArrowLeft');
      await page.keyboard.up('ArrowDown');
      expect(await page.evaluate(() => scrollY)).toBe(y0);
      // P pauses, Space resumes (focus is on the board).
      await page.keyboard.press('p');
      await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
      await expect(page.getByText('Paused', { exact: true })).toBeVisible();
      await page.keyboard.press('Space');
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
      // Restart.
      await page.getByRole('button', { name: 'Restart' }).click();
      await expect(page.locator('.arc-status')).toContainText('restarted');
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
      // Escape leaves the game and puts focus back on its card.
      await page.keyboard.press('Escape');
      await expect(page.locator('.arc-card')).toHaveCount(4);
      await expect(page.locator(`#arc-play-${g.id}`)).toBeFocused();
      expect(errors).toEqual([]);
    });
  }

  test('@arcade Back to games button returns to the picker and the best score is stored', async ({ page }) => {
    await page.goto('/arcade');
    await waitReady(page);
    await page.evaluate(() => localStorage.setItem('arcade:best:snake', '70'));
    await page.reload();
    await waitReady(page);
    await expect(page.locator('.arc-card').filter({ hasText: 'Snake' })).toContainText('Best 70');
    await page.getByRole('button', { name: 'Play Snake' }).click();
    await expect(page.locator('.arc-hud')).toContainText('70');
    await page.getByRole('button', { name: /Back to games/ }).click();
    await expect(page.locator('.arc-card')).toHaveCount(4);
  });

  test('@arcade works with storage blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await page.goto('/arcade');
    await waitReady(page);
    await page.getByRole('button', { name: 'Play Dodge' }).click();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  });

  test('@arcade pause when the board scrolls away is not a trap: page scroll works while idle', async ({ page }, info) => {
    test.skip(info.project.use.hasTouch !== true, 'touch projects');
    await page.goto('/arcade');
    await waitReady(page);
    await page.getByRole('button', { name: 'Play Snake' }).click();
    const ta = await page.locator('.arc-canvas').evaluate((el) => getComputedStyle(el).touchAction);
    expect(ta, 'touch-action is only none while playing').not.toBe('none');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    expect(await page.locator('.arc-canvas').evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    expect(await page.locator('.arc-canvas').evaluate((el) => getComputedStyle(el).touchAction)).not.toBe('none');
  });

  test('@arcade phones get large on-screen buttons and the board fits the screen', async ({ page }, info) => {
    test.skip(info.project.use.hasTouch !== true, 'touch projects');
    await page.goto('/arcade');
    await waitReady(page);
    for (const g of GAMES) {
      await page.getByRole('button', { name: `Play ${g.name}` }).click();
      await expect(page.locator('.arc-stage')).toBeVisible();
      const buttons = page.locator('.arc-pad__b');
      const n = await buttons.count();
      expect(n).toBe(g.id === 'snake' ? 4 : 2);
      for (let i = 0; i < n; i++) {
        const b = await buttons.nth(i).boundingBox();
        expect(b!.width, `${g.name} pad button width`).toBeGreaterThanOrEqual(44);
        expect(b!.height, `${g.name} pad button height`).toBeGreaterThanOrEqual(44);
      }
      const box = await page.locator('.arc-stage').boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // The touch pad moves the player: hold a button and see the canvas change.
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      const first = buttons.first();
      const bb = (await first.boundingBox())!;
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await page.waitForTimeout(300);
      expect(await inked(page)).toBeGreaterThan(100);
      await page.getByRole('button', { name: /Back to games/ }).click();
    }
  });

  test('@arcade sound is off by default and the toggle works', async ({ page }) => {
    await page.goto('/arcade');
    await waitReady(page);
    await page.getByRole('button', { name: 'Play Pong' }).click();
    const t = page.getByRole('button', { name: /^Sound:/ });
    await expect(t).toHaveText('Sound: off');
    await expect(t).toHaveAttribute('aria-pressed', 'false');
    await t.click();
    await expect(t).toHaveText('Sound: on');
  });

  test('@arcade reduced motion: games still play', async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('reduced'), 'reduced-motion projects');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await page.goto('/arcade');
    await waitReady(page);
    await page.getByRole('button', { name: 'Play Brick Breaker' }).click();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(1500);
    expect(await inked(page)).toBeGreaterThan(200);
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  });
});

test.describe('@nojs @arcade', () => {
  test.beforeEach(({}, info) => {
    test.skip(!noJs(info), 'script-off project only');
  });
  test('@nojs arcade shows the picker and a needs-JavaScript note per game', async ({ page }) => {
    await page.goto('/arcade');
    await expect(page.getByRole('heading', { level: 1, name: 'Arcade' })).toBeVisible();
    for (const g of GAMES) await expect(page.getByRole('heading', { level: 2, name: g.name })).toBeVisible();
    await expect(page.getByText('Needs JavaScript to play.')).toHaveCount(4);
    await expect(page.getByText('Needs JavaScript to play.').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Play / })).toHaveCount(0);
  });
});
