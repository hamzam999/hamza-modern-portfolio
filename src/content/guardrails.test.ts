import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Project } from '../types/content';
import { CARDS } from './cards';
import { formatRange } from './format';
import { EXPERIENCES } from './experience';
import { PROFILE } from './profile';
import { EARLIER_WORK, PROJECTS } from './projects';
import * as site from './site';
import { en } from './i18n/en';
import { enRoutes } from './i18n/en.routes';

const BANNED = /\b(elevate[sd]?|seamless(ly)?|unleash(es|ed)?|cutting-edge|passionate|pixel-perfect|results-driven)\b/i;
const DASH = /[–—]/;

/** Every string reachable from a value, with its key path. */
function strings(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => strings(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => strings(x, `${path}.${k}`));
  return [];
}

/** Project fields that render as visible text (not slugs, urls, ids, dates or flags). */
const visible = PROJECTS.flatMap((p) => {
  const { slug, updated, flags, link, year, yearStatus, yearSource, ...rest } = p as unknown as Record<string, unknown>;
  void updated; void flags; void year; void yearStatus; void yearSource; void link;
  return strings(rest, slug as string);
});

describe('content guardrails', () => {
  it('never contains a phone number in src/content', () => {
    const phone = /(\+\s?\d{1,3}[\s-]?\d{4,}|\b\d{5}[\s-]?\d{5}\b|\+91|9919)/;
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
    for (const f of walk(__dirname)) {
      if (f.endsWith('.test.ts')) continue;
      expect(readFileSync(f, 'utf8'), f).not.toMatch(phone);
    }
  });

  it('no en or em dash in rendered strings (ranges go through formatRange)', () => {
    const bad = visible.filter(([, s]) => DASH.test(formatRange(s))).map(([k]) => k);
    expect(bad).toEqual([]);
    const cardStrings = strings(CARDS).filter(([, s]) => DASH.test(s)).map(([k]) => k);
    expect(cardStrings).toEqual([]);
    const siteStrings = strings({ site, en, enRoutes }).filter(([, s]) => DASH.test(s)).map(([k]) => k);
    expect(siteStrings).toEqual([]);
    const other = strings({ PROFILE, EXPERIENCES, EARLIER_WORK }).filter(([, s]) => DASH.test(formatRange(s))).map(([k]) => k);
    expect(other).toEqual([]);
  });

  it('no banned words in any rendered string', () => {
    const all = [...visible, ...strings({ site, en, enRoutes }), ...strings({ PROFILE, EXPERIENCES, EARLIER_WORK })];
    expect(all.filter(([, s]) => BANNED.test(s)).map(([k]) => k)).toEqual([]);
  });

  it('keeps facts the owner corrected', () => {
    const by = (slug: string) => PROJECTS.find((p) => p.slug === slug) as unknown as Project;
    expect(by('nft-marketplace').stack.join(' ')).not.toMatch(/solidity/i);
    const b = by('berbanto-atelier');
    expect([...b.stack, ...(b.tools ?? [])].join(' ')).not.toMatch(/claude/i);
    expect(JSON.stringify(by('gesim'))).not.toMatch(/founding engineer|\bSBT\b/i);
  });

  it('never mentions the old game', () => {
    const all = JSON.stringify({ PROJECTS, site, en, enRoutes, PROFILE });
    expect(all).not.toMatch(/Archive Quest|Passport|\bXP\b/);
  });
});
