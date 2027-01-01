import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { PROJECTS } from '../../src/content/projects';
import { CATEGORY_LABEL, type ProjectCategory } from '../../src/types/content';

// Same rule as CATEGORY_GROUPS in cards.ts, rebuilt from PROJECTS (cards.ts imports JSON, which this runner cannot load).
const TONE: Record<string, string> = { interactive: 'blue', ecommerce: 'butter', web3: 'lilac', product: 'mint', ai: 'aqua', wordpress: 'peach' };
const CATEGORY_GROUPS = (Object.keys(CATEGORY_LABEL) as ProjectCategory[])
  .map((category, i) => {
    const cards = PROJECTS.filter((p) => p.category === category);
    return { label: CATEGORY_LABEL[category], tone: TONE[category]!, cards, featured: cards.filter((c) => c.featured).length, i };
  })
  .filter((g) => g.cards.length > 0)
  .sort((a, b) => b.featured - a.featured || b.cards.length - a.cards.length || a.i - b.i);

const NAMES = PROJECTS.flatMap((p) => [p.title, p.cardTitle].map((n) => ({ n, slug: p.slug })));

test.describe('@home-links', () => {
  test('@home-links every project mention on the home page opens its detail page', async ({ page }) => {
    await page.goto('/');
    const r = await page.evaluate((names) => {
      const main = document.querySelector('main')!;
      const unlinked: string[] = [];
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        const el = node.parentElement!;
        if (el.closest('.ew, .sr-only, script, style')) continue;
        for (const { n, slug } of names) {
          if (!text.includes(n)) continue;
          const href = `/projects/${slug}`;
          let ok = false;
          for (let a: HTMLElement | null = el; a && a !== main; a = a.parentElement) {
            if (a.matches(`a[href="${href}"]`) || ((a.matches('.card, .bxw') && a.querySelector(`a[href="${href}"]`)))) ok = true;
          }
          if (!ok) unlinked.push(`${n} in <${el.tagName.toLowerCase()} class="${el.className}">`);
        }
      }
      const links = [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/projects/"], header a[href^="/projects/"], footer a[href^="/projects/"]')].map((a) => a.getAttribute('href')!);
      const nested = [...document.querySelectorAll('main a, main button')].filter((e) => e.querySelector('a, button, input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])')).map((e) => e.outerHTML.slice(0, 80));
      const perCard = [...document.querySelectorAll('.card')].map((c) => c.querySelectorAll('a[href^="/projects/"]').length);
      const earlierLinks = document.querySelectorAll('.ew a').length;
      return { unlinked, links, nested, perCard, earlierLinks };
    }, NAMES);
    expect(r.unlinked).toEqual([]);
    expect(r.nested).toEqual([]);
    expect(r.earlierLinks).toBe(0);
    expect(r.perCard.length).toBeGreaterThan(0);
    for (const n of r.perCard) expect(n).toBe(1);
    const slugs = new Set(PROJECTS.map((p) => p.slug as string));
    for (const href of new Set(r.links)) {
      const slug = href.replace('/projects/', '');
      expect(slugs.has(slug), href).toBe(true);
      if (existsSync('dist/projects')) expect(existsSync(`dist/projects/${slug}/index.html`), `prerendered ${href}`).toBe(true);
    }
  });

  test('@home-links work cards, flip cards, floats and categories are links', async ({ page }) => {
    await page.goto('/');
    for (const c of ['navig', 'codeslytic-budget', 'lammles', 'gesim']) {
      await expect(page.locator(`#work .card a.case-link[href="/projects/${c}"]`)).toHaveCount(1);
    }
    await expect(page.locator('#build .bxw a.bx__go')).toHaveCount(5);
    await expect(page.locator('#hero a.float')).toHaveCount(2);
    for (const a of await page.locator('#hero a.float').all()) await expect(a).toHaveAttribute('aria-label', /project details$/);
  });

  test('@home-links categories: all visible, real counts, big titles, tones, ordered by featured', async ({ page }, info) => {
    await page.goto('/');
    const cats = page.locator('#work .cat');
    await expect(cats).toHaveCount(CATEGORY_GROUPS.length);
    const min = (info.project.use.viewport?.width ?? 1440) >= 768 ? 32 : 26;
    for (const [i, g] of CATEGORY_GROUPS.entries()) {
      const c = cats.nth(i);
      await expect(c.locator('.cat__t')).toHaveText(g.label);
      await expect(c.locator('.cat__n')).toHaveText(`${g.cards.length} ${g.cards.length === 1 ? 'project' : 'projects'}`);
      await expect(c.locator('.cat__l a')).toHaveCount(g.cards.length);
      await expect(c).toHaveAttribute('data-tone', g.tone);
      const fs = await c.locator('.cat__t').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(fs).toBeGreaterThanOrEqual(min);
      for (const a of await c.locator('.cat__l a').all()) {
        const box = await a.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(43.5);
      }
    }
    const feats = CATEGORY_GROUPS.map((g) => g.featured);
    expect(feats).toEqual([...feats].sort((a, b) => b - a));
    expect(CATEGORY_GROUPS.reduce((n, g) => n + g.cards.length, 0)).toBe(PROJECTS.length);
    const tones = new Set(CATEGORY_GROUPS.map((g) => g.tone));
    expect(tones.size).toBe(CATEGORY_GROUPS.length);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('@home-links axe finds no serious issue on the linked home page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});
