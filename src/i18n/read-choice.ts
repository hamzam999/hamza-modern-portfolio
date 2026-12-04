import { isLocale, type Locale } from './locales';

const KEY = 'lang:v1';
const COOKIE = 'site_lang';

export function readChoice(): Locale | null {
  try {
    const v = localStorage.getItem(KEY);
    if (isLocale(v)) return v;
  } catch { /* storage blocked */ }
  try {
    const m = new RegExp(`(?:^|; )${COOKIE}=(\\w+)`).exec(document.cookie);
    if (isLocale(m?.[1])) return m![1] as Locale;
  } catch { /* cookies blocked */ }
  return null;
}
