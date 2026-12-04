import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Hooks = { __aq: { reset: () => void; state: () => { xp: number; events: Record<string, string> } }; __pong: { s: Record<string, number | string>; setPlayerAlong: (v: number) => void } };

const canvas = (page: Page) => page.getByRole('img', { name: /Reel Pong game field/ });
const phase = (page: Page) => canvas(page).getAttribute('data-phase');

test.beforeEach(async ({ page }) => {
  await page.goto('/arcade');
  await page.waitForFunction(() => '__aq' in window && '__pong' in window);
  await page.evaluate(() => (window as unknown as Hooks).__aq.reset());
});

test.describe('@arcade', () => {
  test('@arcade page content, one H1, controls and the game picker', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Arcade');
    await expect(page.getByTestId('pong-score')).toContainText('You 0');
    await expect(page.getByTestId('pong-score')).toContainText('CPU 0');
    await expect(page.getByRole('button', { name: 'Start game' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Normal' })).toBeChecked();
    await expect(page.getByRole('navigation', { name: 'Pick a game' }).getByRole('button')).toHaveCount(4);
    await expect(page.getByText('Coming later')).toHaveCount(0);
    await expect(page.getByTestId('arcade-early')).toContainText('You found the arcade early');
    expect(await page.content()).not.toMatch(/\+91|9919/);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });

  test('@arcade canvas is sized to the field and picks an orientation', async ({ page }) => {
    const box = await canvas(page).boundingBox();
    expect(box).not.toBeNull();
    const o = await canvas(page).getAttribute('data-orientation');
    const ratio = (box?.width ?? 0) / (box?.height ?? 1);
    if (o === 'landscape') expect(ratio).toBeCloseTo(1.6, 1);
    else expect(ratio).toBeCloseTo(0.625, 1);
    const vw = page.viewportSize()?.width ?? 0;
    expect(box?.width ?? 0).toBeLessThanOrEqual(vw);
  });

  test('@arcade keyboard: Space starts, P pauses, Space resumes', async ({ page }) => {
    await canvas(page).focus();
    await page.keyboard.press('Space');
    await expect.poll(() => phase(page)).toMatch(/serve|play/);
    await page.keyboard.press('p');
    await expect.poll(() => phase(page)).toBe('paused');
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
    await page.keyboard.press('Space');
    await expect.poll(() => phase(page)).toMatch(/serve|play|point/);
    await page.keyboard.press('Escape');
    await expect.poll(() => phase(page)).toBe('paused');
  });

  test('@arcade keyboard moves the paddle and arrow keys do not scroll while playing', async ({ page }) => {
    await canvas(page).focus();
    await page.keyboard.press('Enter');
    const o = await canvas(page).getAttribute('data-orientation');
    const [down, up] = o === 'portrait' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowDown', 'ArrowUp'];
    const y0 = await page.evaluate(() => window.scrollY);
    const a = await page.evaluate(() => Number((window as unknown as Hooks).__pong.s.playerAlong));
    await page.keyboard.down(down);
    await page.waitForTimeout(250);
    await page.keyboard.up(down);
    const b = await page.evaluate(() => Number((window as unknown as Hooks).__pong.s.playerAlong));
    expect(b, `phase ${await phase(page)} axis`).toBeGreaterThan(a + 20);
    await page.keyboard.down(up);
    await page.waitForTimeout(250);
    await page.keyboard.up(up);
    const c = await page.evaluate(() => Number((window as unknown as Hooks).__pong.s.playerAlong));
    expect(c).toBeLessThan(b - 20);
    expect(await page.evaluate(() => window.scrollY)).toBe(y0);
  });

  test('@arcade pointer drag sets the paddle', async ({ page }) => {
    const box = await canvas(page).boundingBox();
    if (!box) throw new Error('no canvas');
    const o = await canvas(page).getAttribute('data-orientation');
    await page.getByRole('button', { name: 'Start game' }).click();
    await canvas(page).scrollIntoViewIfNeeded();
    const b2 = (await canvas(page).boundingBox()) ?? box;
    const at = (f: number) => (o === 'portrait' ? { x: b2.x + b2.width * f, y: b2.y + b2.height * 0.9 } : { x: b2.x + b2.width * 0.1, y: b2.y + b2.height * f });
    await page.mouse.move(at(0.5).x, at(0.5).y);
    await page.mouse.move(at(0.2).x, at(0.2).y);
    const v = await page.evaluate(() => Number((window as unknown as Hooks).__pong.s.playerAlong));
    expect(v).toBeGreaterThan(40);
    expect(v).toBeLessThan(90);
  });

  test('@arcade pauses on window blur and when scrolled away', async ({ page }) => {
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect.poll(() => phase(page)).toMatch(/serve|play/);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect.poll(() => phase(page)).toBe('paused');
    await page.getByRole('button', { name: 'Resume' }).click();
    await expect.poll(() => phase(page)).toMatch(/serve|play|point/);
    await page.evaluate(() => {
      const sp = document.createElement('div');
      sp.id = 'spacer';
      sp.style.height = '3000px';
      document.body.prepend(sp);
      window.scrollTo(0, 2900);
    });
    await expect.poll(() => phase(page)).toBe('paused');
  });

  test('@arcade pauses when a dialog opens', async ({ page }) => {
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect.poll(() => phase(page)).toMatch(/serve|play/);
    await page.getByRole('button', { name: /^Open passport/ }).click();
    await expect.poll(() => phase(page)).toBe('paused');
  });

  test('@arcade scoreboard live region announces points and the result', async ({ page }) => {
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect.poll(() => phase(page)).toMatch(/serve|play/);
    await page.evaluate(() => {
      const s = (window as unknown as Hooks).__pong.s as Record<string, number | string>;
      s.phase = 'play'; s.across = 478; s.vAcross = 300; s.cpuAlong = 10; s.along = 250; s.vAlong = 0;
    });
    await expect(page.getByTestId('pong-live')).toHaveText('You 1, CPU 0');
    await expect(page.getByTestId('pong-score')).toContainText('You 1');
  });

  test('@arcade winning grants XP once, lands the stamp and records the win', async ({ page }) => {
    await page.getByRole('button', { name: 'Start game' }).click();
    await page.evaluate(() => {
      const s = (window as unknown as Hooks).__pong.s as Record<string, number | string>;
      s.playerScore = 4; s.phase = 'play'; s.across = 478; s.vAcross = 300; s.cpuAlong = 10; s.along = 250; s.vAlong = 0;
    });
    await expect(page.getByTestId('pong-live')).toContainText('You win, 5 to 0. +120 FR. Arcade stamp earned.');
    await expect(page.getByRole('img', { name: /Reel Pong champion/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
    const xp = await page.evaluate(() => (window as unknown as Hooks).__aq.state().xp);
    expect(xp).toBe(120);
    // A second win is worth 30 and does not land a second stamp.
    await page.getByRole('button', { name: 'Play again' }).click();
    await expect(page.getByRole('img', { name: /Reel Pong champion/ })).toHaveCount(0);
    await page.evaluate(() => {
      const s = (window as unknown as Hooks).__pong.s as Record<string, number | string>;
      s.playerScore = 4; s.phase = 'play'; s.across = 478; s.vAcross = 300; s.cpuAlong = 10; s.along = 250; s.vAlong = 0;
    });
    await expect(page.getByTestId('pong-live')).toContainText('You win, 5 to 0. +30 FR.');
    expect(await page.evaluate(() => (window as unknown as Hooks).__aq.state().xp)).toBe(150);
  });

  test('@arcade losing says CPU wins and grants nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Start game' }).click();
    await page.evaluate(() => {
      const s = (window as unknown as Hooks).__pong.s as Record<string, number | string>;
      s.cpuScore = 4; s.phase = 'play'; s.across = 2; s.vAcross = -300; s.playerAlong = 290; s.along = 20; s.vAlong = 0;
    });
    await expect(page.getByTestId('pong-live')).toContainText('CPU wins');
    await expect(page.locator('.pong__result')).toHaveText('CPU wins. Play again?');
    expect(await page.evaluate(() => (window as unknown as Hooks).__aq.state().xp)).toBe(0);
  });

  test('@arcade accessible mode disables difficulty and shows the note', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Accessible mode' }).check();
    await expect(page.getByRole('radio', { name: 'Hard' })).toBeDisabled();
    await expect(page.getByText(/slower ball, no speed-up, larger paddle/)).toBeVisible();
    await page.getByRole('checkbox', { name: 'Accessible mode' }).uncheck();
    await page.getByRole('radio', { name: 'Hard' }).check();
    await expect(page.getByRole('radio', { name: 'Hard' })).toBeChecked();
  });

  test('@arcade controls are at least 44 px tall', async ({ page }) => {
    for (const loc of [page.getByRole('button', { name: 'Start game' }), page.getByRole('radio', { name: 'Easy' }).locator('xpath=..'), page.getByRole('checkbox', { name: 'Accessible mode' }).locator('xpath=..')]) {
      const b = await loc.boundingBox();
      expect(b?.height ?? 0).toBeGreaterThanOrEqual(43.5);
    }
  });
});

const NEW_GAMES = [
  { title: 'Brick Breaker', file: 'bricks' },
  { title: 'Snake', file: 'snake' },
  { title: 'Dodge', file: 'dodge' },
] as const;
const field = (page: Page, title: string) => page.getByRole('img', { name: new RegExp(`${title} game field`) });
const picker = (page: Page) => page.getByRole('navigation', { name: 'Pick a game' });

test.describe('@arcade picker and the three extra games', () => {
  test('@arcade picker lists four games, Reel Pong is picked, the others load only when picked', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (r) => { if (/\/assets\/(bricks|snake|dodge|ArcadeGame)/.test(r.url())) requested.push(r.url()); });
    await page.goto('/arcade');
    await page.waitForLoadState('networkidle');
    const names = await picker(page).getByRole('button').evaluateAll((els) => els.map((e) => e.querySelector('span')?.textContent));
    expect(names).toEqual(['Reel Pong', 'Brick Breaker', 'Snake', 'Dodge']);
    await expect(picker(page).getByRole('button', { name: /^Reel Pong/ })).toHaveAttribute('aria-pressed', 'true');
    expect(requested, 'no game chunk before a pick').toEqual([]);
    await picker(page).getByRole('button', { name: /^Snake/ }).click();
    await expect(field(page, 'Snake')).toBeVisible();
    expect(requested.some((u) => /snake/.test(u))).toBe(true);
    expect(requested.some((u) => /bricks|dodge/.test(u))).toBe(false);
  });

  for (const g of NEW_GAMES) {
    test(`@arcade ${g.title}: starts, pauses, restarts, Escape returns, no console errors, no overflow, axe`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('/arcade');
      await page.waitForFunction(() => '__aq' in window);
      await picker(page).getByRole('button', { name: new RegExp(`^${g.title}`) }).click();
      const c = field(page, g.title);
      await expect(c).toBeVisible();
      await expect(c).toHaveAttribute('data-phase', 'ready');
      await expect(page.getByTestId('arc-score')).toContainText('Score 0');
      await expect(page.getByTestId('arc-score')).toContainText('Best');
      await page.getByRole('button', { name: 'Start game' }).click();
      await expect(c).toHaveAttribute('data-phase', 'running');
      await expect(page.getByTestId('arc-live')).toContainText('started');
      await page.getByRole('button', { name: 'Pause' }).click();
      await expect(c).toHaveAttribute('data-phase', 'paused');
      await page.getByRole('button', { name: 'Resume' }).click();
      await expect(c).toHaveAttribute('data-phase', 'running');
      await page.keyboard.press('p');
      await expect(c).toHaveAttribute('data-phase', 'paused');
      await page.keyboard.press('Space');
      await expect(c).toHaveAttribute('data-phase', 'running');
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'Restart' }).click();
      await expect(c).toHaveAttribute('data-phase', 'running');
      await expect(page.getByTestId('arc-live')).toContainText('restarted');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(0);
      await page.keyboard.press('p');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('img', { name: /Reel Pong game field/ })).toBeVisible();
      await expect(field(page, g.title)).toHaveCount(0);
      await expect(picker(page).getByRole('button', { name: /^Reel Pong/ })).toBeFocused();
      expect(errors).toEqual([]);
    });
  }

  test('@arcade keyboard steers Brick Breaker and Dodge, arrows do not scroll', async ({ page }) => {
    await page.goto('/arcade');
    for (const title of ['Brick Breaker', 'Dodge'] as const) {
      await picker(page).getByRole('button', { name: new RegExp(`^${title}`) }).click();
      const c = field(page, title);
      await page.getByRole('button', { name: 'Start game' }).click();
      await expect(c).toHaveAttribute('data-phase', 'running');
      const y0 = await page.evaluate(() => window.scrollY);
      const before = await c.screenshot();
      await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(350);
      await page.keyboard.up('ArrowLeft');
      const after = await c.screenshot();
      expect(Buffer.compare(before, after)).not.toBe(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(y0);
    }
  });

  test('@arcade touch pad: Snake pad is at least 44 px and steers, no overflow at 390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/arcade');
    await picker(page).getByRole('button', { name: /^Snake/ }).click();
    const pad = page.getByRole('group', { name: 'Touch controls' });
    await expect(pad).toBeVisible();
    for (const n of ['Up', 'Left', 'Down', 'Right']) {
      const b = await pad.getByRole('button', { name: n, exact: true }).boundingBox();
      expect(b?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(b?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
    for (const n of ['Start game', 'Restart']) {
      const b = await page.getByRole('button', { name: n }).boundingBox();
      expect(b?.height ?? 0).toBeGreaterThanOrEqual(43.5);
    }
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(field(page, 'Snake')).toHaveAttribute('data-phase', 'running');
    await pad.getByRole('button', { name: 'Up', exact: true }).click();
    await pad.getByRole('button', { name: 'Left', exact: true }).click();
    await expect(field(page, 'Snake')).toHaveAttribute('data-phase', /running|over/);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });

  test('@arcade best score is kept in localStorage and blocked storage does not break the game', async ({ page }) => {
    await page.goto('/arcade');
    await page.evaluate(() => localStorage.setItem('arcade:best:dodge', '42'));
    await picker(page).getByRole('button', { name: /^Dodge/ }).click();
    await expect(page.getByTestId('arc-score')).toContainText('Best 42');
    await page.context().addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await page.reload();
    await picker(page).getByRole('button', { name: /^Dodge/ }).click();
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(field(page, 'Dodge')).toHaveAttribute('data-phase', 'running');
  });
});
