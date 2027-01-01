import { describe, expect, test } from 'vitest';
import { LOCALES } from '@/i18n/locales';
import { loadPack } from '@/i18n/packs';
import { getAllRoutes, getRouteMeta } from '@/seo/meta';

describe('meta lengths', () => {
  test('every page in every language: description at most 160, title at most 70, no duplicate descriptions', async () => {
    await Promise.all(LOCALES.map((l) => loadPack(l)));
    const bad: string[] = [];
    const seen = new Map<string, string>();
    for (const r of getAllRoutes()) {
      const m = getRouteMeta(r);
      if (m.robots === 'noindex') continue;
      if (m.description.length > 160) bad.push(`${r} description ${m.description.length}`);
      if (m.title.length > 70) bad.push(`${r} title ${m.title.length}`);
      const dup = seen.get(m.description);
      if (dup) bad.push(`${r} duplicates ${dup}`);
      seen.set(m.description, r);
    }
    expect(bad).toEqual([]);
  });
});
