import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Project } from '@/types/content';
import { PROFILE } from '../profile';
import { EARLIER_WORK, PROJECTS } from '../projects';
import { EXPERIENCES } from '../experience';
import { SKILL_BRANCHES } from '../skills';
import { INTERVIEW_DATA } from '../interview';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { enLate } from './en.late';
import { enLazy } from './en.lazy';
import { es } from './es';
import { fr } from './fr';
import { data as dAr } from './projects.ar';
import { data as dDe } from './projects.de';
import { data as dEs } from './projects.es';
import { data as dFr } from './projects.fr';
import { llmsEn } from './llms.en';
import { llms as lAr } from './llms.ar';
import { llms as lDe } from './llms.de';
import { llms as lEs } from './llms.es';
import { llms as lFr } from './llms.fr';
import { getAllRoutes, getAlternates, getRouteMeta } from '@/seo/meta';
import { LOCALES, dirOf, splitPath } from '@/i18n/locales';
import { registerPack } from '@/i18n/packs';
import { pack as pAr } from './pack.ar';
import { pack as pDe } from './pack.de';
import { pack as pEs } from './pack.es';
import { pack as pFr } from './pack.fr';

const EN = { ...en, ...enLazy, ...enLate };
const CATS = { ar, de, es, fr } as const;
const DATA = { ar: dAr, de: dDe, es: dEs, fr: dFr } as const;
const LLMS = { ar: lAr, de: lDe, es: lEs, fr: lFr } as const;
const LANGS = ['ar', 'de', 'es', 'fr'] as const;

function leaves(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => leaves(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => leaves(x, `${path}.${k}`));
  return [];
}
const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
// Maps whose keys are English texts or content ids are checked separately.
const FREE = /\.(genres|topics|alts)\./;
const keys = (o: unknown) => leaves(o).map(([k]) => k).filter((k) => !FREE.test(k)).sort();

describe('catalogues', () => {
  for (const l of LANGS) {
    it(`${l}: same keys and {placeholders} as English`, () => {
      expect(keys(CATS[l])).toEqual(keys(EN));
      const a = Object.fromEntries(leaves(EN).filter(([k]) => !FREE.test(k)));
      const b = Object.fromEntries(leaves(CATS[l]));
      // Singular forms may drop the number (Arabic "one skill" has no {n}).
      const bad = Object.keys(a).filter((k) => !/\.(moreOne|lostOne)$/.test(k) && slots(a[k]!) !== slots(b[k]!));
      expect(bad).toEqual([]);
    });
    it(`${l}: no empty strings, no dashes, no phone number`, () => {
      const all = [...leaves(CATS[l]), ...leaves(DATA[l]), ...leaves(LLMS[l])];
      expect(all.filter(([k, s]) => s === '' && !/location$/.test(k)).map(([k]) => k)).toEqual([]);
      expect(all.filter(([, s]) => /[–—]/.test(s)).map(([k]) => k)).toEqual([]);
      expect(all.filter(([, s]) => /(\+\s?\d{1,3}[\s-]?\d{4,}|\+91|9919)/.test(s)).map(([k]) => k)).toEqual([]);
    });
    it(`${l}: llms labels have the English keys`, () => {
      expect(leaves(LLMS[l]).map(([k]) => k).sort()).toEqual(leaves(llmsEn).map(([k]) => k).sort());
    });
    it(`${l}: machine-translation header and reviewed flag`, () => {
      const src = readFileSync(new URL(`./${l}.ts`, import.meta.url), 'utf8');
      expect(src.startsWith('// machine-translated by Claude, reviewed: false')).toBe(true);
      expect(src).toMatch(/export const reviewed = \{[^}]*false/);
    });
    it(`${l}: every project genre and interview topic is translated or intentionally kept`, () => {
      const t = CATS[l];
      expect(Object.keys(t.interview.topics).sort()).toEqual([...new Set(INTERVIEW_DATA.map((q) => q.title))].sort());
      for (const g of Object.keys(t.genres)) expect(PROJECTS.some((p) => p.genre === g), g).toBe(true);
    });
    it(`${l}: projects, earlier work, experience, skills and profile are complete`, () => {
      const d = DATA[l];
      expect(Object.keys(d.projects).sort()).toEqual(PROJECTS.map((p) => p.slug).sort());
      for (const p0 of PROJECTS) {
        const p = p0 as Project;
        const x = d.projects[p.slug as keyof typeof d.projects];
        expect(Boolean(x.role), `${p.slug} role`).toBe(Boolean(p.role));
        expect(x.highlights?.length).toBe(p.highlights?.length);
        expect(x.claims?.length).toBe(p.claims?.length);
        expect(x.productScope?.length).toBe(p.productScope?.length);
        expect(x.seoTitle.length).toBeLessThanOrEqual(70);
      }
      expect(Object.keys(d.earlier).sort()).toEqual(EARLIER_WORK.map((w) => w.name).sort());
      expect(Object.keys(CATS[l].earlier.alts).sort()).toEqual(EARLIER_WORK.map((w) => w.name).sort());
      for (const e of EXPERIENCES) expect(d.experience[e.id as keyof typeof d.experience].details.length).toBe(e.details.length);
      expect(Object.keys(d.skills.titles).sort()).toEqual(SKILL_BRANCHES.map((b) => b.id).sort());
      expect(d.profile.summary.length).toBe(PROFILE.summary.length);
    });
  }
  it('Arabic shows the name in Arabic script; the others keep the Latin name', () => {
    expect(ar.name).toBe('محمد حمزة');
    for (const l of ['de', 'es', 'fr'] as const) expect(CATS[l].name).toBe('Mohammad Hamza');
  });
});

describe('every route x language', () => {
  registerPack('ar', pAr); registerPack('de', pDe); registerPack('es', pEs); registerPack('fr', pFr);
  it('has meta with canonical, six hreflang links (incl. x-default) and its own language', () => {
    const routes = getAllRoutes();
    expect(routes.length).toBe(LOCALES.length * (PROJECTS.length + 5));
    for (const r of routes) {
      const { locale, path } = splitPath(r);
      const m = getRouteMeta(r);
      expect(m.locale).toBe(locale);
      expect(m.title.length, r).toBeLessThanOrEqual(70);
      if (path === '/404') { expect(m.robots).toBe('noindex'); continue; }
      expect(m.canonical, r).toContain(locale === 'en' ? 'https://' : `/${locale}`);
      expect(m.alternates.length).toBe(6);
      expect(m.alternates.at(-1)).toEqual({ locale: 'x-default', href: getAlternates(path).at(-1)!.href });
      expect(m.alternates.find((a) => a.locale === 'x-default')!.href).not.toMatch(/\/(ar|de|es|fr)(\/|$)/);
    }
    expect(dirOf('ar')).toBe('rtl');
    expect(dirOf('de')).toBe('ltr');
  });
  it('translated titles differ from English on the home page', () => {
    for (const l of LANGS) expect(getRouteMeta(l === 'ar' ? '/ar' : `/${l}`).title).not.toBe(getRouteMeta('/').title);
  });
});
