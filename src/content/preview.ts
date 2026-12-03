// Which live project sites may be shown in an iframe. framable.json is written by scripts/check-framable.mjs
// (a build-time header check; a browser cannot detect a blocked iframe). `null` means unchecked and counts as not framable.
import framable from './framable.json';

type Entry = { framable: boolean | null };
const entries = framable.projects as Record<string, Entry | undefined>;

export const isFramable = (slug: string): boolean => entries[slug]?.framable === true;
