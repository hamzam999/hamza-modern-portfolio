import { isLocale, type Locale } from './locales';

/** Best supported locale for a browser language list (`navigator.languages`), or null when none matches. */
export function matchBrowserLocale(langs: readonly string[]): Locale | null {
  for (const l of langs) {
    const code = l.toLowerCase().split('-')[0];
    if (isLocale(code)) return code;
  }
  return null;
}
