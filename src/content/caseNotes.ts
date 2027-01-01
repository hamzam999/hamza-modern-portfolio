/**
 * Owner-written case-study notes that do not exist yet. A block with `placeholder: true` renders in development
 * only, as a clearly marked prompt, and never reaches a production build. Add the real text, drop the flag.
 */
export interface CaseNote {
  text: string;
  placeholder?: boolean;
}
export const CASE_IDEAS: Record<string, CaseNote> = {
  navig: { text: 'Owner to write: the idea behind turning one particle field into waves, waterfalls and data streams (3 to 5 sentences).', placeholder: true },
  'codeslytic-budget': { text: 'Owner to write: why offline-first, and what the sync rules had to guarantee (3 to 5 sentences).', placeholder: true },
};
