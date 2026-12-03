import type { Project } from '../types/content';
import { EARLIER_WORK, PROJECT_CORE, type EarlierName, type ProjectSlug } from './projects.core';
import { PROJECT_TEXT } from './projects.text';

export { EARLIER_WORK };
export type { EarlierName, ProjectSlug };

/**
 * All projects in full: the short part (projects.core.ts) merged with the long English text (projects.text.ts).
 * Code that only needs names, years, links and one-liners (the home page, the cards) imports projects.core.ts instead.
 */
export const PROJECTS: readonly (Project & { slug: ProjectSlug })[] = PROJECT_CORE.map((c) => ({ ...c, ...PROJECT_TEXT[c.slug] }));

export const FEATURED = PROJECTS.filter((p) => p.featured);
