// Pack registry. English is always present (it is in the main bundle). Another language's pack is registered by the
// server entry (all of them) or loaded once by the client before it hydrates a page in that language.
import { en } from '@/content/i18n/en';
import type { Catalogue } from '@/content/i18n/en';
import type { Pack } from '@/content/i18n/data';
import { DEFAULT_LOCALE, type Locale } from './locales';

/** `en` lacks the arcade, interview and shelf strings until those chunks load (en.register.ts); every component that reads them is in those chunks. */
export const EN_PACK: Pack = { t: en as Catalogue, d: null };
const packs: Partial<Record<Locale, Pack>> = { en: EN_PACK };

export const getPack = (l: Locale): Pack | undefined => packs[l];
export const registerPack = (l: Locale, p: Pack) => { packs[l] = p; };
/** The pack of a locale, English when it is not loaded (server-side meta lookups and the game store use this). */
export const packOr = (l: Locale): Pack => packs[l] ?? EN_PACK;

type Loader = () => Promise<Pack>;
/** Each non-English pack is its own chunk (catalogue plus translated data). */
const LOADERS: Record<Exclude<Locale, 'en'>, Loader> = {
  ar: () => import('@/content/i18n/pack.ar').then((m) => m.pack),
  de: () => import('@/content/i18n/pack.de').then((m) => m.pack),
  es: () => import('@/content/i18n/pack.es').then((m) => m.pack),
  fr: () => import('@/content/i18n/pack.fr').then((m) => m.pack),
};

export async function loadPack(l: Locale): Promise<Pack> {
  const have = packs[l];
  if (have) return have;
  const p = await LOADERS[l as Exclude<Locale, 'en'>]();
  packs[l] = p;
  return p;
}

/** Locale of the page the browser is on (from the URL; the game store reads it for announcements). */
export const activeLocale = (pathname: string): Locale => {
  const m = /^\/(ar|de|es|fr)(?=\/|$)/.exec(pathname);
  return (m?.[1] as Locale | undefined) ?? DEFAULT_LOCALE;
};
