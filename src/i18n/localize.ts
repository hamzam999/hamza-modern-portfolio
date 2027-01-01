// Applies a language's data pack on top of the English content files. English returns the content unchanged.
import { useMemo } from 'react';
import { CARDS, CATEGORY_GROUPS, makeCards, makeCategoryGroups, type Card } from '@/content/cards';
import type { DataText } from '@/content/i18n/data';
import { EXPERIENCES } from '@/content/experience';
import { PROFILE } from '@/content/profile';
import { EARLIER_WORK } from '@/content/projects.core';
import type { PROJECTS } from '@/content/projects';
import { SKILL_BRANCHES } from '@/content/skills';
import type { Experience, Project, SkillBranch } from '@/types/content';
import { usePack } from './react';

type AnyProject = (typeof PROJECTS)[number] | Project;

export function localizeProject<P extends AnyProject>(p: P, d: DataText | null): P {
  const x = d?.projects[p.slug as keyof DataText['projects']];
  if (!x) return p;
  const claims = 'claims' in p && p.claims ? p.claims.map((c, i) => ({ ...c, text: x.claims?.[i] ?? c.text })) : undefined;
  return {
    ...p,
    oneLiner: x.oneLiner,
    roleLine: x.roleLine,
    synopsis: x.synopsis,
    engagement: x.engagement,
    role: p.role === null ? null : (x.role ?? p.role),
    highlights: x.highlights ?? ('highlights' in p ? p.highlights : undefined),
    productScope: x.productScope ?? ('productScope' in p ? p.productScope : undefined),
    claims,
    media: { ...p.media, alt: x.alt },
    seo: { ...p.seo, title: x.seoTitle, description: x.seoDescription, llmsSummary: x.llmsSummary },
  };
}

export const localizeExperiences = (d: DataText | null): readonly Experience[] =>
  !d ? EXPERIENCES : EXPERIENCES.map((e) => ({ ...e, ...d.experience[e.id as keyof DataText['experience']] }));

export const localizeBranches = (d: DataText | null): readonly SkillBranch<string>[] =>
  !d
    ? SKILL_BRANCHES
    : SKILL_BRANCHES.map((b) => ({ ...b, title: d.skills.titles[b.id] ?? b.title, nodes: b.nodes.map((n) => ({ ...n, name: d.skills.names[n.id] ?? n.name })) }));

export const localizeProfile = (d: DataText | null) =>
  !d ? PROFILE : { ...PROFILE, title: d.profile.title, currentRole: d.profile.currentRole, summary: d.profile.summary, award: d.profile.award, education: { ...PROFILE.education, degree: d.profile.degree } };

export const localizeEarlier = (d: DataText | null) =>
  !d ? EARLIER_WORK : EARLIER_WORK.map((w) => ({ ...w, ...d.earlier[w.name] }));

export function useCards(): readonly Card[] {
  const { t, d } = usePack();
  return useMemo(() => (d ? makeCards(t, d) : CARDS), [t, d]);
}
export function useCategoryGroups() {
  const { t, d } = usePack();
  const cards = useCards();
  return useMemo(() => (d ? makeCategoryGroups(cards, t.cards.categories) : CATEGORY_GROUPS), [t, d, cards]);
}
export const useProjectText = <P extends AnyProject>(p: P): P => {
  const { d } = usePack();
  return useMemo(() => localizeProject(p, d), [p, d]);
};
export const useExperiences = () => { const { d } = usePack(); return useMemo(() => localizeExperiences(d), [d]); };
export const useBranches = () => { const { d } = usePack(); return useMemo(() => localizeBranches(d), [d]); };
export const useProfile = () => { const { d } = usePack(); return useMemo(() => localizeProfile(d), [d]); };
export const useEarlier = () => { const { d } = usePack(); return useMemo(() => localizeEarlier(d), [d]); };
