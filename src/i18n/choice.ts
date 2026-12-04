// The visitor's language choice: a first-party cookie plus localStorage, both optional (every access is guarded).
import type { Locale } from './locales';

const KEY = 'lang:v1';
const COOKIE = 'site_lang';

export function saveChoice(l: Locale): void {
  try { localStorage.setItem(KEY, l); } catch { /* storage blocked */ }
  try { document.cookie = `${COOKIE}=${l}; path=/; max-age=31536000; SameSite=Lax`; } catch { /* cookies blocked */ }
}
