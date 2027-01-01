import { EXPERIENCE_UPDATED } from '@/content/experience';
import { PROFILE_UPDATED } from '@/content/profile';
import { PROJECT_CORE as PROJECTS } from '@/content/projects.core';
import { SKILLS_UPDATED } from '@/content/skills';

const max = (dates: readonly string[]) => dates.reduce((a, b) => (a > b ? a : b));
export const PROJECTS_UPDATED = max(PROJECTS.map((p) => p.updated));
/** Latest `updated` across all content files: lastmod for `/` and `/projects` when relevant. */
export const CONTENT_UPDATED = max([PROJECTS_UPDATED, PROFILE_UPDATED, EXPERIENCE_UPDATED, SKILLS_UPDATED]);
