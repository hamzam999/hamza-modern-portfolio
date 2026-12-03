import { expect, test } from '@playwright/test';
import { waitReady } from './helpers';

const narrow = (info: { project: { use: { viewport?: { width: number } | null } } }) => (info.project.use.viewport?.width ?? 0) < 900;

test.describe('@shell', () => {
  test('@shell header shows the logo mark, the nav (Menu button on phones) and Hire me', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Mohammad Hamza' })).toBeVisible();
    if (narrow(info)) {
      await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    } else {
      const nav = page.getByRole('navigation', { name: 'Main' });
      for (const n of ['Work', 'How I work', 'Contact', 'Arcade']) await expect(nav.getByRole('link', { name: n, exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    }
    await expect(page.getByRole('link', { name: /^Hire me/ })).toBeVisible();
  });

  test('@shell menu dialog opens, traps focus, closes on Escape and restores focus', async ({ page }, info) => {
    test.skip(!narrow(info), 'Menu button is below 900 px only');
    await page.goto('/');
    await waitReady(page);
    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Work', exact: true })).toBeVisible();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('@shell menu link navigates after closing and focuses main', async ({ page }, info) => {
    test.skip(!narrow(info), 'Menu button is below 900 px only');
    await page.goto('/');
    await waitReady(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Work', exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.locator('#main')).toBeFocused();
  });

  test('@shell footer links are present and the email is mailto', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer).toHaveCount(1);
    const hrefs = await footer.locator('a').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
    expect(hrefs.some((h) => h.startsWith('mailto:'))).toBe(true);
    expect(hrefs.some((h) => h.includes('linkedin.com'))).toBe(true);
    expect(hrefs.some((h) => h.includes('github.com'))).toBe(true);
    expect(hrefs.some((h) => h === '/llms.txt')).toBe(true);
  });

  test('@shell app works when localStorage throws', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const boom = () => {
        throw new Error('blocked');
      };
      Storage.prototype.getItem = boom;
      Storage.prototype.setItem = boom;
      Storage.prototype.removeItem = boom;
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });

  test('@shell skip link moves focus to main', async ({ page }) => {
    await page.goto('/projects');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /Skip to/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });
});
