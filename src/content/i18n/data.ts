// The shape of the translated content data (projects, earlier work, experience, skills, profile). English lives in the
// content files themselves (projects.ts and friends); every other language supplies this object as `projects.<lang>.ts`.
import type { EARLIER_WORK, ProjectSlug } from '../projects';

export type EarlierName = (typeof EARLIER_WORK)[number]['name'];
export type ExperienceId = 'founder' | 'thl' | 'ith' | 'freelance';

export interface ProjectText {
  synopsis: string;
  engagement: string;
  /** Present exactly when the English project has a role. */
  role?: string;
  highlights?: string[];
  /** Texts of `claims`, in order. */
  claims?: string[];
  productScope?: string[];
  alt: string;
  seoTitle: string;
  seoDescription: string;
  llmsSummary: string;
}

export interface DataText {
  projects: Record<ProjectSlug, ProjectText>;
  earlier: Record<EarlierName, { context: string; description: string }>;
  experience: Record<ExperienceId, { role: string; company: string; location: string; details: string[] }>;
  skills: {
    /** Branch titles by branch id. */
    titles: Record<string, string>;
    /** Display names of the descriptive skills (tool names stay as they are), by skill id. */
    names: Record<string, string>;
  };
  profile: { title: string; currentRole: string; summary: string[]; award: string; degree: string };
}

export interface Pack {
  t: import('./en').Catalogue;
  /** null for English: the content files are the English data. */
  d: DataText | null;
}
