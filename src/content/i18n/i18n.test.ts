import { describe, expect, it } from 'vitest';
import { PROFILE } from '../profile';
import { EARLIER_WORK, PROJECTS } from '../projects';
import { EXPERIENCES } from '../experience';
import { SKILL_BRANCHES } from '../skills';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { enLate } from './en.late';
import { enRoutes } from './en.routes';
import { es } from './es';
import { fr } from './fr';
import { llmsEn } from './llms.en';
import { llms as llmsAr } from './llms.ar';
import { llms as llmsDe } from './llms.de';
import { llms as llmsEs } from './llms.es';
import { llms as llmsFr } from './llms.fr';
import { data as dAr } from './projects.ar';
import { data as dDe } from './projects.de';
import { data as dEs } from './projects.es';
import { data as dFr } from './projects.fr';
import { slugOf } from '../skills';

const EN = { ...en, ...enRoutes, ...enLate };
const CATS = { ar, de, es, fr } as const;
const DATA = { ar: dAr, de: dDe, es: dEs, fr: dFr } as const;
const LLMS = { ar: llmsAr, de: llmsDe, es: llmsEs, fr: llmsFr } as const;
const LANGS = ['ar', 'de', 'es', 'fr'] as const;

/** Every leaf path with its string value (arrays are indexed). Marked runs `{ mark }` count as strings. */
function leaves(v: unknown, path = ''): [string, string][] {
  if (typeof v === 'string') return [[path, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => leaves(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => leaves(x, `${path}.${k}`));
  return [];
}
const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const DASH = /[–—]/;
const PHONE = /(\+\s?\d{1,3}[\s-]?\d{4,}|\b\d{5}[\s-]?\d{5}\b|\+91|9919)/;

describe('catalogues', () => {
  for (const l of LANGS) {
    it(`${l}: same keys, array lengths and {placeholders} as English`, () => {
      const byPath = (x: [string, string][]) => [...x].sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0));
      const a = byPath(leaves(EN));
      const b = byPath(leaves(CATS[l]));
      expect(b.map(([k]) => k)).toEqual(a.map(([k]) => k));
      // Singular forms may drop the number ('one project' in Arabic has no {n}).
      const bad = a.filter(([k, s], i) => !/\.(projectOne|ballLostOne)$/.test(k) && slots(s) !== slots(b[i]![1])).map(([k]) => k);
      expect(bad).toEqual([]);
    });
    it(`${l}: no empty strings, no dashes, no phone number`, () => {
      const all = [...leaves(CATS[l]), ...leaves(DATA[l]), ...leaves(LLMS[l])];
      expect(all.filter(([, s]) => s === '' && !/location$/.test('')).filter(([k]) => !/\.location$/.test(k)).map(([k]) => k)).toEqual([]);
      expect(all.filter(([, s]) => DASH.test(s)).map(([k]) => k)).toEqual([]);
      expect(all.filter(([, s]) => PHONE.test(s)).map(([k]) => k)).toEqual([]);
    });
    it(`${l}: llms labels have the English keys`, () => {
      expect(leaves(LLMS[l]).map(([k]) => k).sort()).toEqual(leaves(llmsEn).map(([k]) => k).sort());
    });
    it(`${l}: carries the reviewed flag and the machine-translation header`, async () => {
      const src = (await import('node:fs')).readFileSync(new URL(`./${l}.ts`, import.meta.url), 'utf8');
      expect(src.startsWith('// machine-translated by Claude, reviewed: false')).toBe(true);
      expect(src).toMatch(/export const reviewed = \{[^}]*false/);
    });
  }
});

describe('translated content data', () => {
  for (const l of LANGS) {
    const d = DATA[l];
    it(`${l}: every project has the same fields and list lengths as English`, () => {
      expect(Object.keys(d.projects).sort()).toEqual(PROJECTS.map((p) => p.slug).sort());
      for (const p of PROJECTS) {
        const x = d.projects[p.slug];
        expect(Boolean(x.role), `${p.slug} role`).toBe(Boolean(p.role));
        expect(x.highlights?.length, `${p.slug} highlights`).toBe(p.highlights?.length);
        expect(x.claims?.length, `${p.slug} claims`).toBe(p.claims?.length);
        expect(x.productScope?.length, `${p.slug} productScope`).toBe(p.productScope?.length);
        for (const f of [x.oneLiner, x.synopsis, x.engagement, x.roleLine, x.alt, x.seoTitle, x.seoDescription, x.llmsSummary]) expect(f.length).toBeGreaterThan(2);
        expect(x.seoTitle.length, `${p.slug} title`).toBeLessThanOrEqual(70);
        // Numbers stay: every digit run in the English claims appears in the translated claim.
        p.claims?.forEach((c, i) => {
          const nums = c.text.match(/\d[\d,.]*/g) ?? [];
          for (const n of nums) expect(x.claims![i]!.replace(/[., \s]/g, ''), `${p.slug} claim ${i}`).toContain(n.replace(/[.,]/g, ''));
        });
      }
    });
    it(`${l}: earlier work, experience, skills and profile are complete`, () => {
      expect(Object.keys(d.earlier).sort()).toEqual(EARLIER_WORK.map((w) => w.name).sort());
      for (const e of EXPERIENCES) expect(d.experience[e.id as keyof typeof d.experience].details.length).toBe(e.details.length);
      expect(Object.keys(d.skills.titles).sort()).toEqual(SKILL_BRANCHES.map((b) => b.id).sort());
      const ids = new Set(SKILL_BRANCHES.flatMap((b) => b.nodes.map((n) => n.id)));
      for (const id of Object.keys(d.skills.names)) expect(ids.has(id), `skill id ${id}`).toBe(true);
      expect(d.profile.summary.length).toBe(PROFILE.summary.length);
    });
    it(`${l}: the bold phrases of the About section appear in the summary`, () => {
      const text = d.profile.summary.join('\n');
      for (const b of CATS[l].about.bold) expect(text, b).toContain(b);
    });
  }
});

describe('English catalogue', () => {
  it('category labels match the shared label table', () => {
    expect(Object.keys(EN.cards.categories).sort()).toEqual(['ai', 'ecommerce', 'interactive', 'product', 'web3', 'wordpress']);
  });
  it('the dots rail has a label for every section id', async () => {
    const { SECTIONS } = await import('../site');
    for (const s of SECTIONS) expect(EN.ui.sections[s.id as keyof typeof EN.ui.sections]).toBeTruthy();
  });
  it('slug helper stays stable (skill ids in translated data)', () => {
    expect(slugOf('Accessibility (WCAG 2.2)')).toBe('accessibility-wcag-2-2');
  });
});
