// Locale basics: pure data and string helpers, safe for the server, the client and Node scripts.
export const LOCALES = ['en', 'ar', 'de', 'es', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

const RTL: readonly Locale[] = ['ar'];
export const isRtl = (l: Locale): boolean => RTL.includes(l);
export const dirOf = (l: Locale): 'rtl' | 'ltr' => (isRtl(l) ? 'rtl' : 'ltr');

/** Native names for the language list, short codes for the pill. */
export const NATIVE_NAME: Record<Locale, string> = { en: 'English', ar: 'العربية', de: 'Deutsch', es: 'Español', fr: 'Français' };
export const SHORT: Record<Locale, string> = { en: 'EN', ar: 'AR', de: 'DE', es: 'ES', fr: 'FR' };

export const isLocale = (s: string | undefined | null): s is Locale => !!s && (LOCALES as readonly string[]).includes(s);

/** Where public files are served from, without the trailing slash: '' on its own, '/classic' inside the merged site. Page URLs never carry it. */
export const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
/** A public-folder file as a URL under BASE. */
export const withBase = (p: string): string => BASE + p;

/** Splits a URL path into its locale and the English-route path: `/de/projects/navig` gives `['de', '/projects/navig']`. */
export function splitPath(pathname: string): { locale: Locale; path: string } {
  const m = /^\/(ar|de|es|fr)(?=\/|$)(.*)$/.exec(pathname);
  if (!m) return { locale: 'en', path: pathname || '/' };
  return { locale: m[1] as Locale, path: m[2] || '/' };
}

/** Prefixes a route path with the locale. Hash-only and external targets are left alone. `/` becomes `/de`, `/#how` becomes `/de#how`. */
export function localePath(locale: Locale, to: string): string {
  if (locale === 'en' || !to.startsWith('/')) return to;
  if (to === '/') return `/${locale}`;
  if (to.startsWith('/#') || to.startsWith('/?')) return `/${locale}${to.slice(1)}`;
  return `/${locale}${to}`;
}

/** Replaces `{name}` placeholders. */
export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
