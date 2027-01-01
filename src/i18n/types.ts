/** A line of text with highlighted phrases: plain strings and { mark } runs. */
export type Rich = readonly (string | { readonly mark: string })[];
/** Builds a Rich value; keeps catalogue literals typed as Rich (a literal with no marks would otherwise infer as string[]). */
export const R = (...parts: (string | { mark: string })[]): Rich => parts;
