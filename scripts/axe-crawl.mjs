// Axe over the built site: every page type in every language at desktop and phone width. Serious or critical violations fail.
// Usage: serve dist (`npx vite preview --port 4174`), then `BASE=http://localhost:4174 node scripts/axe-crawl.mjs [--all-slugs]`.
import AxeBuilder from '@axe-core/playwright';
import { existsSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE ?? 'http://localhost:4174';
const LOCALES = ['', '/ar', '/de', '/es', '/fr'];
// Page types: home, index, a live-framable project, a blocked one, a private one, the arcade and the 404.
const PAGES = ['/', '/projects', '/projects/navig', '/projects/lammles', '/projects/unified-trading-crm', '/arcade', '/no-such-page'];
const SIZES = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }];

const cached = process.env.PLAYWRIGHT_BROWSERS_PATH ?? `${process.env.HOME}/.cache/ms-playwright`;
let executablePath;
try { if (!existsSync(chromium.executablePath())) throw new Error('missing'); } catch {
  const dir = existsSync(cached) ? readdirSync(cached).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()[0] : undefined;
  if (dir) executablePath = ['chrome-linux64/chrome', 'chrome-linux/chrome'].map((r) => `${cached}/${dir}/${r}`).find(existsSync);
}
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const failures = [];
let n = 0;
for (const size of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.width < 700, hasTouch: size.width < 700 });
  const page = await ctx.newPage();
  for (const loc of LOCALES) {
    for (const p of PAGES) {
      const url = BASE + (loc + (p === '/' ? '' : p) || '/');
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForFunction(() => document.documentElement.classList.contains('is-loaded'), null, { timeout: 15000 }).catch(() => {});
      // Reveal everything (one-shot scroll animations) then let the page settle before axe reads colours.
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(30); }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1500);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      n++;
      for (const v of bad) failures.push(`${size.name} ${url}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' | ')}`);
    }
  }
  await ctx.close();
}
await browser.close();
console.log(`axe: ${n} pages checked`);
if (failures.length) {
  console.error(`axe: ${failures.length} serious or critical violation(s)\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('axe: 0 serious or critical violations');
