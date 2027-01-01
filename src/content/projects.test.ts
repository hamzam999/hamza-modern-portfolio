import { describe, expect, it } from 'vitest';
import { FEATURED as CARD_FEATURED } from './cards';
import { EARLIER_WORK, FEATURED, PROJECTS } from './projects';
import { SKILL_BRANCHES } from './skills';
import { EXPERIENCES } from './experience';
import framable from './framable.json';

const slugs = new Set<string>(PROJECTS.map((p) => p.slug));

describe('project content', () => {
  it('has unique projects (18 as of Round 4) and 5 earlier-work entries', () => {
    expect(PROJECTS).toHaveLength(18);
    expect(slugs.size).toBe(PROJECTS.length);
    expect(EARLIER_WORK).toHaveLength(5);
  });

  it('has featured projects', () => {
    expect(FEATURED.length).toBeGreaterThanOrEqual(1);
  });
  it('respects title lengths', () => {
    for (const p of PROJECTS) {
      expect(p.cardTitle.length, p.slug).toBeLessThanOrEqual(28);
    }
  });

  it('keeps private and offline projects free of external URLs', () => {
    for (const p of PROJECTS) {
      if (p.link.kind === 'private' || p.link.kind === 'offline') {
        expect('url' in p.link, p.slug).toBe(false);
      }
    }
  });

  it('does not contain removed projects', () => {
    expect(slugs.has('skyai-3d-robot')).toBe(false);
    expect(JSON.stringify({ PROJECTS, EARLIER_WORK })).not.toMatch(/valerie|skyai/i);
  });

  it('resolves every skill and experience project reference', () => {
    for (const b of SKILL_BRANCHES) {
      for (const e of b.evidence) {
        if (!e.startsWith('experience:')) expect(slugs.has(e), e).toBe(true);
        else expect(EXPERIENCES.some((x) => x.id === e.slice('experience:'.length)), e).toBe(true);
      }
    }
    for (const x of EXPERIENCES) for (const s of x.relatedProjects ?? []) expect(slugs.has(s)).toBe(true);
  });

  it('every project has the card fields and no removed spine fields', () => {
    for (const p of PROJECTS) {
      expect(p.oneLiner.length, p.slug).toBeGreaterThan(10);
      expect(p.roleLine.length, p.slug).toBeGreaterThan(5);
      expect(['full', 'compact'], p.slug).toContain(p.tier);
      expect(['ith', 'freelance'], p.slug).toContain(p.lane);
      expect(p, p.slug).not.toHaveProperty('spine');
      expect(p, p.slug).not.toHaveProperty('spineTitle');
    }
  });

  it('FEATURED slugs exist and cards agree', () => {
    expect(FEATURED.length).toBeGreaterThanOrEqual(1);
    for (const f of CARD_FEATURED) expect(slugs.has(f), f).toBe(true);
    expect(CARD_FEATURED).toHaveLength(6);
  });

  it('preview.url mirrors the live link, and framable.json covers every preview', () => {
    const entries = framable.projects as Record<string, { url: string; framable: boolean | null }>;
    for (const p of PROJECTS) {
      const preview = (p as { preview?: { url: string } }).preview;
      if (p.link.kind === 'live') expect(preview?.url, p.slug).toBe(p.link.url);
      else expect(preview, p.slug).toBeUndefined();
      if (preview) expect(entries[p.slug]?.url, p.slug).toBe(preview.url);
      else expect(entries[p.slug], p.slug).toBeUndefined();
    }
  });
});
