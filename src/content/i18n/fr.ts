// machine-translated by Claude, reviewed: false
// SKELETON: English text, to be replaced by the translation.
import { en, type Catalogue } from './en';
import { enRoutes } from './en.routes';
import { enLate } from './en.late';

export const reviewed = { ui: false, home: false } as const;

export const fr: Catalogue = { ...en, ...enRoutes, ...enLate };
