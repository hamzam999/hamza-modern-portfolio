// Applies a language's data pack on top of the English content files. English returns the content unchanged.
import { useMemo } from 'react';
import type { DataText } from '@/content/i18n/data';
import type { Catalogue } from '@/content/i18n/en';
import { EXPERIENCES } from '@/content/experience';
import { PROFILE } from '@/content/profile';
import { EARLIER_WORK, FEATURED, PROJECTS } from '@/content/projects';
import { SKILL_BRANCHES } from '@/content/skills';
import type { Experience, Project, SkillBranch, SkillNode } from '@/types/content';
import { usePack } from './react';

type AnyProject = (typeof PROJECTS)[number] | Project;

export function localizeProject<P extends AnyProject>(p: P, d: DataText | null, t: Catalogue): P {
  const genre = t.genres[p.genre] ?? p.genre;
  const x = d?.projects[p.slug as keyof DataText['projects']];
  if (!x) return genre === p.genre ? p : { ...p, genre };
  const claims = 'claims' in p && p.claims ? p.claims.map((c, i) => ({ ...c, text: x.claims?.[i] ?? c.text })) : undefined;
  return {
    ...p,
    genre,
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

export const localizeExperiences = (d: DataText | null): readonly Experience<string>[] =>
  !d ? EXPERIENCES : EXPERIENCES.map((e) => ({ ...e, ...d.experience[e.id as keyof DataText['experience']] }));

/** A skill node whose `name` is translated; `tech` keeps the English name, which the icon lookup needs. */
export type LocalSkill = SkillNode<string> & { tech: string };
export type LocalBranch = Omit<SkillBranch<string>, 'nodes'> & { nodes: readonly LocalSkill[] };
export const localizeBranches = (d: DataText | null): readonly LocalBranch[] =>
  SKILL_BRANCHES.map((b) => ({
    ...b,
    title: d?.skills.titles[b.id] ?? b.title,
    nodes: b.nodes.map((n) => ({ ...n, tech: n.name, name: d?.skills.names[n.id] ?? n.name })),
  }));

export const localizeProfile = (d: DataText | null) =>
  !d ? PROFILE : { ...PROFILE, title: d.profile.title, currentRole: d.profile.currentRole, summary: d.profile.summary, award: d.profile.award, education: { ...PROFILE.education, degree: d.profile.degree } };

export const localizeEarlier = (d: DataText | null) =>
  !d ? EARLIER_WORK : EARLIER_WORK.map((w) => ({ ...w, ...d.earlier[w.name] }));

export function useProjects(): readonly Project[] {
  const { t, d } = usePack();
  return useMemo(() => (d || Object.keys(t.genres).length ? PROJECTS.map((p) => localizeProject(p as Project, d, t)) : (PROJECTS as readonly Project[])), [t, d]);
}
export function useFeatured(): readonly Project[] {
  const all = useProjects();
  return useMemo(() => FEATURED.map((f) => all.find((p) => p.slug === f.slug) ?? (f as Project)), [all]);
}
export const useExperiences = () => { const { d } = usePack(); return useMemo(() => localizeExperiences(d), [d]); };
export const useBranches = () => { const { d } = usePack(); return useMemo(() => localizeBranches(d), [d]); };
export const useProfile = () => { const { d } = usePack(); return useMemo(() => localizeProfile(d), [d]); };
export const useEarlier = () => { const { d } = usePack(); return useMemo(() => localizeEarlier(d), [d]); };
