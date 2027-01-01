import { expect, test } from '@playwright/test';
import { EXPERIENCES } from '../../src/content/experience';
import { PROFILE } from '../../src/content/profile';
import { EARLIER_WORK, PROJECTS } from '../../src/content/projects';
import { SKILL_BRANCHES } from '../../src/content/skills';

// The restored content (everything the previous site showed except the game and the interview framework). Runs on every project,
// including no-JS: the prerendered HTML has all of it.
const skillCount = SKILL_BRANCHES.reduce((n, b) => n + b.nodes.length, 0);

test.describe('@home-content', () => {
  test('@home-content headings are ordered: one h1, then h2 sections, no skipped level', async ({ page }) => {
    await page.goto('/');
    const levels = await page.locator('main h1, main h2, main h3').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!, `heading ${i}`).toBeLessThanOrEqual(1);
    const h2 = await page.locator('main h2').evaluateAll((els) => els.map((e) => e.id));
    expect(h2).toEqual(['about-title', 'build-title', 'work-title', 'skills-title', 'how-title', 'experience-title', 'contact-title']);
  });

  test('@home-content about: three paragraphs, eight facts, five stats, learning backend', async ({ page }) => {
    await page.goto('/');
    const about = page.locator('#about');
    await expect(about.locator('.ab__bio p')).toHaveCount(PROFILE.summary.length);
    await expect(about.locator('.ab__facts > div')).toHaveCount(8);
    await expect(about.locator('.pf li')).toHaveCount(5);
    await expect(about).toContainText('Currently learning backend development (Node.js, Express, PostgreSQL).');
    await expect(about.locator('.pf li').nth(1).locator('b')).toHaveAttribute('data-count', String(PROJECTS.length));
    await expect(about.locator('.pf')).toContainText('30 to 50%');
    await expect(about.locator('.pf li b[data-count]')).toHaveCount(4);
    const px = await about.locator('.ab__bio p').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(px).toBeGreaterThanOrEqual(19.5);
  });

  test('@home-content skills: 10 categories, core strip, every skill present as text', async ({ page }) => {
    await page.goto('/');
    expect(skillCount).toBe(77);
    const skills = page.locator('#skills');
    await expect(skills.locator('.sk2__panel')).toHaveCount(10);
    await expect(skills.locator('.sk2__pill')).toHaveCount(77);
    await expect(skills.locator('.sk2__pill.is-core')).toHaveCount(SKILL_BRANCHES.flatMap((b) => b.nodes).filter((n) => n.depth === 'core').length);
    await expect(skills.locator('.sk__core li')).toHaveCount(SKILL_BRANCHES.flatMap((b) => b.nodes).filter((n) => n.depth === 'core').length);
    expect(await skills.locator('.sk2__panel.is-active a[href^="/projects/"]').count()).toBeGreaterThanOrEqual(3);
    expect(await skills.locator('.tech svg use').count()).toBeGreaterThan(40);
    const px = await skills.locator('.sk2__pill').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(px).toBeGreaterThanOrEqual(17.5);
  });

  test('@home-content work: all projects are linked from home, earlier work has full descriptions', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('#work a[href^="/projects/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    for (const p of PROJECTS) expect(hrefs, p.slug).toContain(`/projects/${p.slug}`);
    await expect(page.locator('#work a[href="/projects"]')).toContainText(`See all ${PROJECTS.length} projects`);
    await expect(page.locator('#work .ew > li')).toHaveCount(EARLIER_WORK.length);
    for (const w of EARLIER_WORK) await expect(page.locator('#work .ew')).toContainText(w.description);
  });

  test('@home-content experience: every role, month and bullet, education and the award sentence', async ({ page }) => {
    await page.goto('/');
    const ex = page.locator('#experience');
    await expect(ex.locator('.rm__list > li')).toHaveCount(EXPERIENCES.length + 1);
    const bullets = EXPERIENCES.flatMap((e) => e.details);
    expect(bullets.length).toBe(14);
    await expect(ex.locator('.rm__d li')).toHaveCount(bullets.length);
    for (const d of bullets) await expect(ex).toContainText(d.slice(0, 60));
    for (const m of ['Jan 2020 to Jan 2022', 'Mar 2022 to Jan 2023', 'Feb 2023 to Dec 2025', 'Jan 2026 to present']) await expect(ex).toContainText(m);
    await expect(ex).toContainText('Bachelor of Computer Science, CSJM University, Kanpur, 2020');
    await expect(ex).toContainText(PROFILE.award);
    await expect(ex.locator('.rm__rel a[href="/projects/agent-workflows"]')).toHaveCount(1);
  });

  test('@home-content hero extras, contact lead, footer, nothing removed leaks back', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('#hero');
    await expect(hero).toContainText('Senior Frontend Engineer');
    await expect(hero).toContainText('India · Remote');
    await expect(hero.locator('.chips .tech')).toHaveCount(5);
    const mq = await page.locator('.mq').evaluate((e) => (e.textContent ?? '').replace(/\s+/g, ' '));
    for (const t of ['Shopify Functions', 'Checkout Extensions', 'Wagmi', 'ERPNext', 'Frappe', 'GLSL', 'Online Store 2.0']) expect(mq).toContain(t);
    expect(await page.locator('.mq span').count()).toBe(26);
    const c = page.locator('#contact');
    await expect(c).toContainText('storefront, a dashboard, a 3D landing page, an ERP');
    await expect(c.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(c.getByRole('link', { name: 'GitHub' })).toBeVisible();
    const foot = page.locator('footer');
    await expect(foot).toContainText('Senior Frontend Engineer');
    await expect(foot.locator('a[href="/projects"]')).toBeVisible();
    await expect(foot).toContainText('©');
    const html = await page.content();
    expect(html).not.toMatch(/Valerie|SkyAI|\+91|Press start|passport|\bXP\b|interview-framework|Open for freelance|I reply within/i);
  });

  test('@home-content copy email button copies and announces it', async ({ page, context }, info) => {
    test.skip(info.project.name.startsWith('nojs'), 'needs JavaScript');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
    await page.goto('/');
    const btn = page.getByRole('button', { name: 'Copy email' });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await expect(page.locator('#contact [role="status"]')).toContainText(/Email address (copied|selected)/);
  });
});
