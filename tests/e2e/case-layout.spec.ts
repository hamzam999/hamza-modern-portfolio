import { expect, test } from '@playwright/test';
import { PROJECTS } from '../../src/content/projects';
import { waitReady } from './helpers';

// Every project page, full (roadmap) or compact (summary only), keeps the banner left and the title right on desktop, and stacks without overflow on phones.
const wide = (info: { project: { name: string } }) => info.project.name === 'desktop-1440';

for (const p of PROJECTS.filter((x) => !x.private)) {
  test(`case layout: ${p.slug}`, async ({ page }, info) => {
    await page.goto(`/projects/${p.slug}/`);
    await waitReady(page);
    const fig = (await page.locator('.case__fig .case-hero').boundingBox())!;
    const h1 = (await page.locator('.case__head h1').boundingBox())!;
    expect(fig.height, 'banner shows in full (16:10)').toBeGreaterThan(fig.width * 0.55);
    expect(h1.width, 'title is not squeezed into a sliver').toBeGreaterThan(260);
    if (wide(info)) {
      expect(h1.x, 'title sits right of the banner').toBeGreaterThan(fig.x + fig.width - 2);
    } else {
      expect(h1.y, 'title stacks below the banner').toBeGreaterThan(fig.y + fig.height - 2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
}
